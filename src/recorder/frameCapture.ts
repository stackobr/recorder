import path from 'node:path';
import { writeFile } from 'node:fs/promises';
import type { BrowserContext, Page } from 'playwright';

/**
 * Captura a pagina em tempo real usando o screencast do Chrome.
 *
 * Esta e a unica forma de capturar tudo o que aparece na tela:
 *
 * - O gravador de video do Playwright ignora iframes de outro dominio, entao
 *   mapas e players saem como area cinza.
 * - O screenshot congela a pagina a cada quadro, entao animacoes, videos e
 *   efeitos de rolagem nao aparecem.
 *
 * O screencast recebe os quadros direto do compositor do navegador, do mesmo
 * jeito que uma gravacao de tela faria: animacoes acontecem normalmente e o
 * conteudo embutido e capturado junto.
 */
export interface FrameCaptureOptions {
  /** Contexto do navegador, usado para abrir a sessao de depuracao. */
  context: BrowserContext;
  /** Pasta onde os quadros serao gravados. */
  framesDir: string;
  /** Quadros por segundo do video final. */
  fps: number;
  /** Duracao do trecho de scroll, em segundos. */
  scrollSeconds: number;
  /** Tempo parado no topo, antes de comecar a rolar. */
  introSeconds: number;
  /** Tempo parado no final, depois de terminar a rolagem. */
  outroSeconds: number;
  /** Distancia total a percorrer, em pixels. */
  distance: number;
  /** Chamado durante a captura, para relatar progresso. */
  onProgress?: (percent: number, detail: string) => void;
}

/** Resultado da captura. */
export interface FrameCaptureResult {
  /** Quantidade de quadros gravados. */
  frameCount: number;
  /** Padrao dos arquivos, no formato aceito pelo FFmpeg. */
  pattern: string;
}

/**
 * Curva de movimento: largada curta, meio constante, chegada suave.
 *
 * E a integral de um perfil de velocidade que sobe de 0 a 1, permanece em 1 e
 * desce de volta a 0, o que garante posicao continua entre os tres trechos.
 */
function easeScroll(t: number): number {
  const rampIn = 0.08;
  const rampOut = 0.28;

  if (t < rampIn) return (t * t) / (2 * rampIn);

  const areaIn = rampIn / 2;
  if (t <= 1 - rampOut) return areaIn + (t - rampIn);

  const areaMiddle = 1 - rampOut - rampIn;
  const p = (t - (1 - rampOut)) / rampOut;
  const areaOut = rampOut * (p - (p * p) / 2);

  return areaIn + areaMiddle + areaOut;
}

/**
 * Grava a apresentacao da pagina e salva os quadros em disco.
 *
 * O movimento roda dentro do navegador, sincronizado com a taxa de quadros da
 * pagina, enquanto o screencast captura em paralelo. E assim que animacoes e
 * rolagem aparecem com naturalidade.
 */
export async function captureFrames(
  page: Page,
  options: FrameCaptureOptions,
): Promise<FrameCaptureResult> {
  const { context, framesDir, fps, scrollSeconds, introSeconds, outroSeconds, distance } =
    options;

  const session = await context.newCDPSession(page);

  let frameIndex = 0;
  const pending: Promise<void>[] = [];

  /*
   * Cada quadro chega como uma imagem pronta. Gravamos em disco e avisamos o
   * navegador que pode enviar o proximo: sem essa confirmacao o screencast
   * para de emitir apos alguns quadros.
   */
  session.on('Page.screencastFrame', (frame) => {
    frameIndex += 1;
    const name = `frame-${String(frameIndex).padStart(6, '0')}.jpg`;

    pending.push(
      writeFile(path.join(framesDir, name), Buffer.from(frame.data, 'base64')).catch(
        () => undefined,
      ),
    );

    session
      .send('Page.screencastFrameAck', { sessionId: frame.sessionId })
      .catch(() => undefined);
  });

  await page.evaluate('window.scrollTo(0, 0)');

  await session.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 92,
    everyNthFrame: 1,
  });

  const totalSeconds = introSeconds + scrollSeconds + outroSeconds;
  const startedAt = Date.now();

  /** Informa o progresso a partir do tempo decorrido. */
  const report = (): void => {
    const elapsed = (Date.now() - startedAt) / 1000;
    const ratio = Math.min(1, elapsed / totalSeconds);
    options.onProgress?.(
      Math.round(15 + ratio * 65),
      `${Math.max(0, totalSeconds - elapsed).toFixed(0)}s restantes`,
    );
  };

  const ticker = setInterval(report, 500);

  try {
    // Pausa inicial, apresentando o hero do site.
    await page.waitForTimeout(introSeconds * 1000);

    /*
     * A rolagem acontece dentro do navegador, quadro a quadro, sincronizada
     * com requestAnimationFrame. Isso mantem o movimento continuo e deixa as
     * animacoes da pagina rodarem normalmente durante a captura.
     */
    if (distance > 0 && scrollSeconds > 0) {
      await page.evaluate(
        `
        (function (totalMs, distance) {
          return new Promise(function (resolve) {
            var rampIn = 0.08;
            var rampOut = 0.28;

            var ease = function (t) {
              if (t < rampIn) return (t * t) / (2 * rampIn);
              var areaIn = rampIn / 2;
              if (t <= 1 - rampOut) return areaIn + (t - rampIn);
              var areaMiddle = 1 - rampOut - rampIn;
              var p = (t - (1 - rampOut)) / rampOut;
              return areaIn + areaMiddle + rampOut * (p - (p * p) / 2);
            };

            var total = ease(1);
            var start = null;

            var frame = function (now) {
              if (start === null) start = now;
              var progress = Math.min(1, (now - start) / totalMs);

              window.scrollTo(0, distance * (ease(progress) / total));

              if (progress < 1) {
                requestAnimationFrame(frame);
                return;
              }
              resolve();
            };

            requestAnimationFrame(frame);
          });
        })(${scrollSeconds * 1000}, ${distance})
        `,
      );
    }

    // Pausa final, com a pagina parada no fim.
    await page.waitForTimeout(outroSeconds * 1000);
  } finally {
    clearInterval(ticker);

    await session.send('Page.stopScreencast').catch(() => undefined);
    // Garante que todos os quadros terminaram de ser gravados em disco.
    await Promise.all(pending);
    await session.detach().catch(() => undefined);
  }

  return {
    frameCount: frameIndex,
    pattern: path.join(framesDir, 'frame-%06d.jpg'),
  };
}

/**
 * Taxa de quadros real da captura.
 *
 * O screencast entrega quadros conforme o navegador desenha, e nao em um
 * ritmo fixo. Para o video ter a duracao correta, calculamos a taxa real a
 * partir de quantos quadros chegaram no tempo total.
 */
export function measuredFps(frameCount: number, seconds: number): number {
  if (seconds <= 0) return 30;
  return Math.max(1, frameCount / seconds);
}
