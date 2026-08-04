import type { Page } from 'playwright';
import { SPEED_PIXELS_PER_SECOND, type ScrollSpeed } from '../types.js';

export interface ScrollOptions {
  /** Duracao total do scroll em segundos. Quando ausente, usa a velocidade. */
  duration?: number;
  /** Preset de velocidade, usado quando nao ha duracao fixa. */
  speed: ScrollSpeed;
}

/** Limites de seguranca para a duracao calculada automaticamente. */
const MIN_AUTO_DURATION_SECONDS = 4;
const MAX_AUTO_DURATION_SECONDS = 120;

/**
 * Mede a altura total rolavel da pagina, em pixels.
 *
 * Considera o maior valor entre `body` e `documentElement` porque sites usam
 * estruturas diferentes, e desconta a altura da janela: o que interessa e
 * quanto ainda da para rolar.
 */
export async function getScrollableHeight(page: Page): Promise<number> {
  // Avaliado como string pelo mesmo motivo descrito em smoothScrollToBottom.
  return page.evaluate(`
    (function () {
      var doc = document.documentElement;
      var body = document.body;
      var totalHeight = Math.max(
        doc.scrollHeight,
        doc.offsetHeight,
        body ? body.scrollHeight : 0,
        body ? body.offsetHeight : 0
      );
      return Math.max(0, totalHeight - window.innerHeight);
    })()
  `) as Promise<number>;
}

/**
 * Calcula quanto tempo o scroll deve durar.
 *
 * Se o usuario informou `--duration`, esse valor manda. Caso contrario a
 * duracao vem da altura da pagina dividida pela velocidade escolhida, sempre
 * dentro de limites razoaveis.
 */
export function resolveScrollDuration(
  scrollableHeight: number,
  options: ScrollOptions,
): number {
  if (options.duration !== undefined) {
    return options.duration;
  }

  if (scrollableHeight <= 0) {
    return MIN_AUTO_DURATION_SECONDS;
  }

  const pixelsPerSecond = SPEED_PIXELS_PER_SECOND[options.speed];
  const raw = scrollableHeight / pixelsPerSecond;

  return Math.min(MAX_AUTO_DURATION_SECONDS, Math.max(MIN_AUTO_DURATION_SECONDS, raw));
}

/**
 * Executa um scroll suave do topo ate o final da pagina.
 *
 * O movimento roda dentro do navegador, sincronizado com `requestAnimationFrame`,
 * para acompanhar a taxa de quadros real da pagina e evitar tremidos.
 *
 * Caracteristicas do movimento:
 * - Easing suave no inicio e no fim, evitando arranque e parada bruscos.
 * - Reavaliacao continua da altura, para acompanhar paginas que crescem com
 *   lazy loading ou animacoes ativadas por scroll.
 * - Nunca pula secoes: a posicao e interpolada quadro a quadro.
 */
export async function smoothScrollToBottom(
  page: Page,
  durationSeconds: number,
): Promise<void> {
  const durationMs = Math.max(0, durationSeconds) * 1000;

  // Importante: este codigo roda dentro do navegador, nao no Node.
  // Por isso ele e escrito como uma string e usa apenas funcoes anonimas.
  // Funcoes nomeadas seriam instrumentadas pelo bundler com o helper `__name`,
  // que nao existe na pagina e quebraria a execucao.
  const script = `
    (function (totalMs) {
      return new Promise(function (resolve) {
        // Easing senoidal "ease-in-out": acelera devagar, mantem ritmo
        // constante no meio e desacelera no fim.
        var ease = function (t) { return -(Math.cos(Math.PI * t) - 1) / 2; };

        var maxScroll = function () {
          var doc = document.documentElement;
          var body = document.body;
          var totalHeight = Math.max(
            doc.scrollHeight,
            doc.offsetHeight,
            body ? body.scrollHeight : 0,
            body ? body.offsetHeight : 0
          );
          return Math.max(0, totalHeight - window.innerHeight);
        };

        if (totalMs <= 0 || maxScroll() <= 0) {
          window.scrollTo(0, maxScroll());
          resolve();
          return;
        }

        var startTime = performance.now();

        var frame = function (now) {
          var progress = Math.min(1, (now - startTime) / totalMs);

          // A altura e relida a cada quadro porque a pagina pode crescer
          // enquanto rola (lazy loading, animacoes que revelam conteudo).
          window.scrollTo(0, maxScroll() * ease(progress));

          if (progress < 1) {
            requestAnimationFrame(frame);
            return;
          }

          // Garante que terminamos exatamente no final, mesmo que a pagina
          // tenha crescido durante o ultimo quadro.
          window.scrollTo(0, maxScroll());
          resolve();
        };

        requestAnimationFrame(frame);
      });
    })(${durationMs})
  `;

  await page.evaluate(script);
}
