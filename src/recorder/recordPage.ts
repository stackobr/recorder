import type { Page } from 'playwright';
import { closeBrowser, launchBrowser } from './browser.js';
import { getScrollableHeight, resolveScrollDuration } from './scroll.js';
import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import { captureFrames, measuredFps } from './frameCapture.js';
import type { RawCapture, RecordOptions } from '../types.js';
import { AppError, describeError } from '../utils/errors.js';
import { silentReporter, type ProgressReporter } from '../progress.js';

/** Tempo maximo de espera pelo carregamento inicial da pagina. */
const NAVIGATION_TIMEOUT_MS = 60_000;

/** Tempo maximo de espera pela estabilizacao da rede apos o carregamento. */
const NETWORK_IDLE_TIMEOUT_MS = 15_000;

/** Tempo maximo de espera ate a pagina mostrar conteudo visivel. */
const VISIBLE_CONTENT_TIMEOUT_MS = 15_000;

/** Tempo maximo de espera pelas imagens durante o pre-carregamento. */
const PRELOAD_IMAGES_TIMEOUT_MS = 20_000;

/**
 * Quantas vezes a pagina e percorrida antes de gravar.
 *
 * Acontece na aba de preparo, que nao entra no video, entao o tempo gasto
 * aqui e investido em qualidade sem aparecer para quem assiste.
 */
const REHEARSAL_PASSES = 3;

/** Quantas vezes tentamos abrir um site que recusou a conexao. */
const BLOCKED_RETRY_ATTEMPTS = 3;

/**
 * Espera base entre as tentativas, em segundos.
 *
 * A espera cresce a cada tentativa (8s, 16s), dando tempo para o site liberar
 * o acesso quando o bloqueio foi por visitas seguidas.
 */
const BLOCKED_RETRY_BASE_SECONDS = 8;

/** Pausa em milissegundos. */
function wait(seconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, seconds * 1000));
}


/**
 * Faz a barra de progresso avancar durante o scroll.
 *
 * O scroll acontece dentro do navegador e nao emite eventos, entao estimamos
 * o avanco pelo tempo decorrido: de 15% no inicio ate 80% no final.
 *
 * @returns O identificador do intervalo, que deve ser limpo ao terminar.
 */
function startScrollProgress(
  durationSeconds: number,
  reporter: ProgressReporter,
): NodeJS.Timeout {
  const startedAt = Date.now();
  const totalMs = Math.max(1, durationSeconds * 1000);

  const interval = setInterval(() => {
    const elapsed = Date.now() - startedAt;
    const ratio = Math.min(1, elapsed / totalMs);
    const remaining = Math.max(0, durationSeconds - elapsed / 1000);

    reporter({
      stage: 'scrolling',
      message: 'Gravando scroll suave...',
      percent: Math.round(15 + ratio * 65),
      detail: `${remaining.toFixed(0)}s restantes`,
    });
  }, 500);

  // Nao impede o processo de encerrar caso algo falhe.
  interval.unref?.();
  return interval;
}

/**
 * Navega ate a URL e espera a pagina ficar pronta para gravar.
 *
 * Usamos `domcontentloaded` como condicao principal porque muitos sites mantem
 * conexoes abertas (analytics, chat, video) que nunca deixariam a rede ociosa.
 * Depois tentamos esperar `networkidle`, mas sem falhar caso nao aconteca.
 */
async function openPage(
  page: Page,
  url: string,
  reporter: ProgressReporter,
): Promise<void> {
  /*
   * Sites com protecao anti-bot as vezes recusam a conexao quando recebem
   * varias visitas seguidas do mesmo endereco, mesmo que a primeira tenha
   * funcionado. O bloqueio costuma ser temporario, entao esperamos um pouco
   * e tentamos de novo, aumentando a espera a cada tentativa.
   */
  let status: number | undefined;

  for (let attempt = 1; attempt <= BLOCKED_RETRY_ATTEMPTS; attempt += 1) {
    let response;

    try {
      response = await page.goto(url, {
        waitUntil: 'domcontentloaded',
        timeout: NAVIGATION_TIMEOUT_MS,
      });
    } catch (error) {
      throw new AppError(
        `Nao foi possivel abrir "${url}": ${describeError(error)}`,
        'Verifique sua conexao, se o endereco esta correto e se o site esta no ar.',
      );
    }

    status = response?.status();

    // 401/403 indicam bloqueio; 429 indica visitas demais em pouco tempo.
    const blocked = status === 403 || status === 401 || status === 429;
    if (!blocked) return finishOpening(page, reporter);

    if (attempt < BLOCKED_RETRY_ATTEMPTS) {
      const waitSeconds = BLOCKED_RETRY_BASE_SECONDS * attempt;

      reporter({
        stage: 'opening',
        message: 'O site pediu para aguardar...',
        percent: 4,
        detail:
          `Tentativa ${attempt} de ${BLOCKED_RETRY_ATTEMPTS}. ` +
          `Esperando ${waitSeconds}s antes de tentar de novo.`,
      });

      await wait(waitSeconds);
    }
  }

  throw new AppError(
    `O site "${url}" recusou a conexao (erro ${status}).`,
    'Este site limita visitas seguidas. Espere alguns minutos e tente de novo, ' +
      'ou use o endereco internacional do site.',
  );
}

/** Conclui a abertura: espera a rede assentar e o conteudo aparecer. */
async function finishOpening(page: Page, reporter: ProgressReporter): Promise<void> {

  try {
    await page.waitForLoadState('networkidle', { timeout: NETWORK_IDLE_TIMEOUT_MS });
  } catch {
    // Normal em sites com conexoes persistentes. A gravacao continua.
    reporter({
      stage: 'opening',
      message: 'Abrindo o site...',
      percent: 5,
      detail: 'A rede continuou ativa; seguindo com a gravacao.',
    });
  }

  await waitForVisibleContent(page, reporter);
}

/**
 * Espera a pagina realmente ter conteudo visivel na tela.
 *
 * Sem isso, sites pesados comecam a ser gravados enquanto ainda estao em
 * branco, e o video abre com uma tela vazia. Esperamos ate que a primeira
 * dobra tenha texto ou imagem carregada, e nao apenas ate o HTML chegar.
 */
async function waitForVisibleContent(
  page: Page,
  reporter: ProgressReporter,
): Promise<void> {
  try {
    // Avaliado como string pelo mesmo motivo descrito em scroll.ts.
    await page.waitForFunction(
      `
      (function () {
        var body = document.body;
        if (!body) return false;

        // Texto visivel na primeira dobra.
        var text = (body.innerText || '').trim();
        if (text.length > 60) return true;

        // Ou alguma imagem grande ja carregada.
        var images = document.images;
        for (var i = 0; i < images.length; i++) {
          var img = images[i];
          if (img.complete && img.naturalWidth > 200) return true;
        }

        return false;
      })()
      `,
      undefined,
      { timeout: VISIBLE_CONTENT_TIMEOUT_MS, polling: 200 },
    );
  } catch {
    // Se estourar o tempo, seguimos assim mesmo: e melhor gravar do que
    // interromper por causa de um site que renderiza de forma incomum.
    reporter({
      stage: 'opening',
      message: 'Abrindo o site...',
      percent: 6,
      detail: 'O conteudo demorou a aparecer; seguindo com a gravacao.',
    });
  }

  // Deixa as fontes assentarem, evitando gravar o texto trocando de fonte.
  try {
    await page.evaluate('document.fonts ? document.fonts.ready : true');
  } catch {
    // Navegadores sem a API de fontes seguem normalmente.
  }
}

/**
 * Prepara a pagina para uma gravacao limpa.
 *
 * Esconde as barras de rolagem e garante que o scroll comece do topo, sem
 * alterar cores, fontes ou layout do site.
 */
async function preparePage(
  page: Page,
  reporter: ProgressReporter,
  options: { preload: boolean } = { preload: true },
): Promise<void> {
  await page.addStyleTag({
    content: `
      /* Esconde a barra de rolagem sem mudar o layout do site. */
      ::-webkit-scrollbar { width: 0 !important; height: 0 !important; }
      html { scrollbar-width: none !important; }
      /* Neutraliza scroll-behavior: smooth do site, que brigaria com o nosso. */
      html, body { scroll-behavior: auto !important; }

      /*
       * Efeitos presos ao scroll causam engasgo na gravacao: o navegador
       * recalcula posicoes a cada quadro e a rolagem trava por instantes.
       * Fixamos esses elementos para que o movimento fique liso.
       */
      * {
        background-attachment: scroll !important;
      }
    `,
  });

  await dismissOverlays(page, reporter);
  await unlockScroll(page);

  /*
   * O percurso de pre-carregamento so roda na aba de preparo.
   *
   * Repeti-lo na aba de gravacao dobraria as requisicoes ao site sem ganho:
   * o conteudo ja esta em cache. Alem de ser mais rapido, isso reduz a
   * chance de o site bloquear por excesso de visitas seguidas.
   */
  if (options.preload) {
    await preloadWholePage(page, reporter);
  }

  await page.evaluate(() => window.scrollTo(0, 0));
}

/**
 * Pre-carrega a pagina inteira antes de comecar a gravar.
 *
 * Sites modernos carregam imagens e secoes so quando elas chegam perto da
 * tela (lazy loading). Se gravassemos direto, o video mostraria blocos
 * cinzas vazios se preenchendo durante o scroll, o que parece amador.
 *
 * Aqui percorremos a pagina toda rapidamente para disparar esse carregamento,
 * esperamos as imagens ficarem prontas e voltamos ao topo. Quando a gravacao
 * comeca, o site ja esta completo.
 */
async function preloadWholePage(page: Page, reporter: ProgressReporter): Promise<void> {
  reporter({
    stage: 'waiting',
    message: 'Carregando o site por completo...',
    percent: 8,
    detail: 'Pre-carregando imagens e secoes para uma gravacao limpa.',
  });

  try {
    // Percorre a pagina em passos de uma tela, dando tempo para o lazy
    // loading disparar em cada secao.
    await page.evaluate(`
      (function () {
        return new Promise(function (resolve) {
          var step = window.innerHeight;
          var position = 0;

          var maxScroll = function () {
            var doc = document.documentElement;
            var body = document.body;
            return Math.max(
              doc.scrollHeight,
              doc.offsetHeight,
              body ? body.scrollHeight : 0,
              body ? body.offsetHeight : 0
            );
          };

          var advance = function () {
            position += step;
            window.scrollTo(0, position);

            if (position < maxScroll()) {
              setTimeout(advance, 120);
              return;
            }

            window.scrollTo(0, 0);
            resolve();
          };

          advance();
        });
      })()
    `);

    // Forca o carregamento de imagens marcadas como lazy: depois do
    // pre-carregamento elas ja podem entrar de vez.
    await page.evaluate(`
      (function () {
        var images = document.images;
        for (var i = 0; i < images.length; i++) {
          if (images[i].loading === 'lazy') images[i].loading = 'eager';
        }
      })()
    `);

    // Espera as imagens da pagina terminarem de carregar. Imagens de fundo
    // em CSS ja foram disparadas pelo percurso acima e sao cobertas pela
    // espera de rede logo em seguida.
    await page.waitForFunction(
      `
      (function () {
        var images = document.images;
        var pending = 0;
        for (var i = 0; i < images.length; i++) {
          if (!images[i].complete) pending++;
        }
        // Toleramos algumas imagens presas, para nao travar a gravacao.
        return pending <= 2;
      })()
      `,
      undefined,
      { timeout: PRELOAD_IMAGES_TIMEOUT_MS, polling: 250 },
    );

    // Depois do percurso, a rede volta a ficar ocupada baixando o que o lazy
    // loading disparou. Esperar ela assentar garante que os banners e as
    // imagens de fundo terminaram de chegar antes da gravacao comecar.
    await page.waitForLoadState('networkidle', { timeout: NETWORK_IDLE_TIMEOUT_MS });

    await primeMediaAndFrames(page);
  } catch {
    // O pre-carregamento e uma melhoria, nao um requisito: se demorar
    // demais, gravamos assim mesmo.
  }

  // Volta ao topo e espera a pagina repintar. Sem essa folga, a gravacao
  // pode comecar no meio do redesenho, capturando uma tela ainda em branco.
  await page.evaluate('window.scrollTo(0, 0)');
  await wait(1);
}

/**
 * Tenta fechar banners de cookies e avisos que cobrem a pagina.
 *
 * Muitos sites abrem um aviso de cookies ou uma campanha logo no carregamento.
 * Se ele continuar aberto, o video grava o banner em vez do site. Procuramos
 * botoes de aceitar/fechar pelos textos e atributos mais comuns.
 *
 * Esta etapa e best-effort: se nada for encontrado, a gravacao segue normal.
 */
async function dismissOverlays(page: Page, reporter: ProgressReporter): Promise<void> {
  /*
   * Textos que uma pessoa procuraria para aceitar ou fechar um aviso.
   *
   * Procurar pelo texto visivel funciona melhor do que adivinhar classes e
   * ids, porque cobre sites em portugues e em ingles sem depender da
   * implementacao de cada banner.
   */
  const acceptTexts = [
    /^(aceitar|aceito|aceitar todos|aceitar cookies)/i,
    /^(accept|accept all|allow all|i agree|agree|got it|ok, got it)/i,
    /^(concordo|entendi|permitir todos|prosseguir|continuar)/i,
  ];

  /**
   * Seletores conhecidos das plataformas de consentimento mais comuns.
   *
   * Sao todos identificadores especificos de banners de cookies. Seletores
   * genericos como `[aria-label="Close"]` foram removidos de proposito:
   * widgets embutidos, como o Google Maps, tambem tem botoes de fechar, e o
   * clique acabava desligando o mapa em vez de um aviso. O resultado era um
   * mapa cinza com "Nao foi possivel carregar as informacoes" no video.
   */
  const knownSelectors = [
    '#onetrust-accept-btn-handler',
    '#didomi-notice-agree-button',
    '#cookiescript_accept',
    '.cc-dismiss',
    '.cc-allow',
    '[id*="cookie" i] button[id*="accept" i]',
    '[class*="cookie" i] button[class*="accept" i]',
  ];

  /** Clica como uma pessoa: move o mouse ate o elemento e so entao clica. */
  const humanClick = async (locator: ReturnType<Page['locator']>): Promise<boolean> => {
    try {
      if (!(await locator.isVisible({ timeout: 400 }))) return false;

      const box = await locator.boundingBox();
      if (box) {
        // O movimento em etapas gera eventos de mouse reais, que alguns
        // banners exigem antes de aceitar o clique.
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
          steps: 8,
        });
        await wait(0.15);
      }

      await locator.click({ timeout: 2000, noWaitAfter: true });
      await wait(0.4);
      return true;
    } catch {
      return false;
    }
  };

  let dismissed = 0;

  // Alguns sites empilham dois avisos (cookies e newsletter), entao damos
  // mais de uma passada.
  for (let round = 0; round < 2; round += 1) {
    let clickedThisRound = false;

    for (const selector of knownSelectors) {
      if (await humanClick(page.locator(selector).first())) {
        dismissed += 1;
        clickedThisRound = true;
        break;
      }
    }

    if (!clickedThisRound) {
      for (const pattern of acceptTexts) {
        /*
         * A busca fica restrita ao documento principal.
         *
         * `page.getByRole` procuraria tambem dentro de iframes, e um botao
         * "Aceitar" ou "OK" de um mapa ou player seria clicado por engano,
         * quebrando o widget no video.
         */
        const byText = page
          .locator('body')
          .getByRole('button', { name: pattern })
          .first();

        if (await humanClick(byText)) {
          dismissed += 1;
          clickedThisRound = true;
          break;
        }
      }
    }

    if (!clickedThisRound) break;
  }

  /*
   * Nao usamos a tecla Escape como ultimo recurso.
   *
   * Ela fecha alguns modais, mas tambem cancela o carregamento de widgets
   * embutidos: em um mapa do Google, o Escape interrompe o desenho e o
   * iframe fica exibindo "Nao foi possivel carregar as informacoes" pelo
   * resto da gravacao. O ganho nao compensa o estrago.
   */

  if (dismissed > 0) {
    reporter({
      stage: 'opening',
      message: 'Preparando o site...',
      percent: 8,
      detail: dismissed === 1 ? 'Aviso fechado.' : `${dismissed} avisos fechados.`,
    });
  }
}

/**
 * Percorre a pagina inteira algumas vezes antes de gravar.
 *
 * Uma unica passada nem sempre basta: sites carregam conteudo em camadas, e
 * secoes que so aparecem depois de outras terminarem ficariam vazias. Descer
 * e subir repetidamente garante que animacoes, imagens, mapas e videos ja
 * estejam prontos e em cache quando a gravacao comecar.
 *
 * Isto roda na aba de preparo, que nunca entra no video final, entao o tempo
 * gasto aqui nao aparece para quem assiste.
 */
async function rehearseScroll(page: Page, reporter: ProgressReporter): Promise<void> {
  for (let pass = 1; pass <= REHEARSAL_PASSES; pass += 1) {
    reporter({
      stage: 'waiting',
      message: 'Carregando o site por completo...',
      percent: 8 + pass,
      detail: `Passada ${pass} de ${REHEARSAL_PASSES}.`,
    });

    try {
      // Desce ate o fim e volta ao topo, dando tempo em cada parada.
      await page.evaluate(`
        (function () {
          return new Promise(function (resolve) {
            var step = Math.round(window.innerHeight * 0.8);
            var going = 1;
            var position = 0;

            var maxScroll = function () {
              var doc = document.documentElement;
              var body = document.body;
              var total = Math.max(
                doc.scrollHeight,
                doc.offsetHeight,
                body ? body.scrollHeight : 0,
                body ? body.offsetHeight : 0
              );
              return Math.max(0, total - window.innerHeight);
            };

            var move = function () {
              position += step * going;

              if (going > 0 && position >= maxScroll()) {
                position = maxScroll();
                going = -1;
              } else if (going < 0 && position <= 0) {
                window.scrollTo(0, 0);
                resolve();
                return;
              }

              window.scrollTo(0, position);
              setTimeout(move, 90);
            };

            move();
          });
        })()
      `);

      // Deixa o que foi disparado nesta passada terminar de chegar.
      await page
        .waitForLoadState('networkidle', { timeout: NETWORK_IDLE_TIMEOUT_MS })
        .catch(() => undefined);
      await primeMediaAndFrames(page);
    } catch {
      // Uma passada que falhe nao impede as seguintes nem a gravacao.
    }
  }

  // Termina no topo, pronto para a gravacao.
  await page.evaluate('window.scrollTo(0, 0)').catch(() => undefined);

  /*
   * Espera final antes de gravar.
   *
   * Mapas e players sao os ultimos a terminar de desenhar, mesmo depois de a
   * rede ficar ociosa. Esta folga evita que eles aparecam pela metade nos
   * primeiros segundos do video.
   */
  await wait(3);
}

/**
 * Prepara videos, mapas e animacoes que so carregam sob certas condicoes.
 *
 * Banners hero em video, mapas incorporados e secoes animadas costumam
 * esperar por interacao ou por visibilidade para carregar. Sem isso, o video
 * final mostra blocos vazios no lugar deles.
 *
 * Tudo aqui e best-effort: se algo falhar, a gravacao continua.
 */
async function primeMediaAndFrames(page: Page): Promise<void> {
  // Um movimento de mouse real destrava conteudo que espera interacao.
  try {
    const size = page.viewportSize();
    if (size) {
      await page.mouse.move(size.width / 2, size.height / 3, { steps: 10 });
      await wait(0.2);
      await page.mouse.move(size.width / 2, size.height / 2, { steps: 10 });
    }
  } catch {
    // Sem viewport definido: seguimos.
  }

  try {
    await page.evaluate(`
      (function () {
        // Da play nos videos e deixa o primeiro quadro pintado. Sem som,
        // porque o video final nao tem audio.
        var videos = document.querySelectorAll('video');
        for (var i = 0; i < videos.length; i++) {
          var video = videos[i];
          video.muted = true;
          video.setAttribute('playsinline', '');
          if (video.preload === 'none') video.preload = 'auto';
          var attempt = video.play();
          if (attempt && attempt.catch) attempt.catch(function () {});
        }

        /*
         * Mapas e players embutidos precisam de um empurrao extra.
         *
         * Alem de tirar o lazy loading, forcamos o navegador a tratar cada
         * iframe como visivel. Muitos widgets, entre eles o Google Maps, so
         * comecam a desenhar quando se julgam na tela; dentro de uma pagina
         * automatizada eles podem nunca chegar a essa conclusao e ficam no
         * estado de erro "Nao foi possivel carregar as informacoes".
         */
        var frames = document.querySelectorAll('iframe');
        for (var j = 0; j < frames.length; j++) {
          var frame = frames[j];

          if (frame.loading === 'lazy') frame.loading = 'eager';

          // Alguns sites so preenchem o src quando o iframe entra na tela.
          var deferred = frame.getAttribute('data-src');
          if (deferred && !frame.getAttribute('src')) {
            frame.setAttribute('src', deferred);
          }

          // Garante que o iframe nao esteja escondido por CSS.
          var frameStyle = window.getComputedStyle(frame);
          if (frameStyle.visibility === 'hidden') {
            frame.style.setProperty('visibility', 'visible', 'important');
          }
          if (parseFloat(frameStyle.opacity) < 0.1) {
            frame.style.setProperty('opacity', '1', 'important');
          }
        }

        /*
         * Avisa a pagina que a janela foi redimensionada e voltou ao foco.
         *
         * Bibliotecas de mapa recalculam o tamanho do canvas nesses eventos.
         * Sem isso, um mapa carregado enquanto estava fora da tela continua
         * desenhado com tamanho zero e aparece em branco no video.
         */
        window.dispatchEvent(new Event('resize'));
        window.dispatchEvent(new Event('focus'));
        document.dispatchEvent(new Event('visibilitychange'));

        /*
         * Muitos sites revelam secoes com IntersectionObserver. Como o
         * percurso de pre-carregamento ja passou por toda a pagina, os
         * elementos que continuam invisiveis provavelmente ficaram presos
         * em um estado intermediario. Aqui garantimos que nenhuma secao
         * fique transparente no video final.
         */
        var hidden = document.querySelectorAll(
          '[data-aos], .aos-init, [class*="fade"], [class*="reveal"]'
        );
        for (var k = 0; k < hidden.length; k++) {
          var style = window.getComputedStyle(hidden[k]);
          if (parseFloat(style.opacity) < 0.1) {
            hidden[k].style.setProperty('opacity', '1', 'important');
            hidden[k].style.setProperty('transform', 'none', 'important');
          }
        }
      })()
    `);
  } catch {
    // Paginas com restricoes de script seguem normalmente.
  }

  /*
   * Nao mexemos no conteudo interno dos iframes.
   *
   * Rolar dentro de um mapa ou disparar eventos nele faz o widget descartar
   * o que ja tinha desenhado e recomecar, e ele acaba capturado no meio do
   * processo, mostrando "Nao foi possivel carregar as informacoes". Deixar
   * o iframe em paz e o que garante que ele apareca pronto no video.
   */

  // Espera os mapas e players terminarem de desenhar.
  await wait(1.5);
}

/**
 * Remove travas de scroll deixadas por modais.
 *
 * Modais costumam aplicar `overflow: hidden` no html/body. Se o modal foi
 * fechado mas a trava permaneceu, a pagina nao rolaria e o video ficaria
 * parado na primeira tela.
 */
async function unlockScroll(page: Page): Promise<void> {
  await page.evaluate(`
    (function () {
      var targets = [document.documentElement, document.body];
      for (var i = 0; i < targets.length; i++) {
        var el = targets[i];
        if (!el) continue;
        var style = window.getComputedStyle(el);
        if (style.overflow === 'hidden' || style.overflowY === 'hidden') {
          el.style.setProperty('overflow', 'auto', 'important');
        }
        if (style.position === 'fixed') {
          el.style.setProperty('position', 'static', 'important');
        }
      }
    })()
  `);
}

/**
 * Grava uma pagina inteira: abre, espera, rola suavemente e encerra.
 *
 * @returns O caminho do video bruto e suas dimensoes reais.
 */
export async function recordPage(
  options: RecordOptions,
  tempDir: string,
  reporter: ProgressReporter = silentReporter,
): Promise<RawCapture> {
  const session = await launchBrowser({
    mode: options.mode,
    headed: options.headed,
  });

  let framesPattern = '';
  let frameCount = 0;
  let capturedSeconds = 1;

  // Pasta onde os quadros capturados ficam ate o FFmpeg monta-los.
  const framesDir = path.join(tempDir, 'frames');
  await mkdir(framesDir, { recursive: true });

  try {
    /*
     * Todo o preparo acontece numa aba descartavel, que e fechada antes da
     * gravacao comecar.
     *
     * O Playwright grava desde que a aba e criada, entao abrir o site na aba
     * final faria o video comecar com a tela em branco, o carregamento, os
     * banners de cookies e o percurso de pre-carregamento. Fazendo isso numa
     * aba separada, o video comeca direto no hero do site, ja pronto, com o
     * cache do navegador aquecido para a aba de gravacao.
     */
    reporter({
      stage: 'opening',
      message: `Preparando o site em modo ${options.mode}...`,
      percent: 5,
      detail: 'Carregando tudo antes de comecar a gravar.',
    });

    const page = await session.context.newPage();
    page.setDefaultTimeout(NAVIGATION_TIMEOUT_MS);

    await openPage(page, options.url, reporter);
    await preparePage(page, reporter);
    // Percorre a pagina algumas vezes para que tudo carregue de verdade.
    await rehearseScroll(page, reporter);

    /*
     * Nao ha nada a descartar do inicio.
     *
     * Como a captura e feita quadro a quadro, sob nosso controle, ela so
     * comeca aqui, com o site ja pronto no topo. O primeiro quadro do video
     * ja e o hero montado.
     */
    reporter({
      stage: 'waiting',
      message: 'Site pronto. Iniciando a captura...',
      percent: 12,
    });

    const scrollableHeight = await getScrollableHeight(page);
    const scrollDuration = resolveScrollDuration(scrollableHeight, {
      ...(options.duration !== undefined ? { duration: options.duration } : {}),
      speed: options.speed,
    });

    reporter({
      stage: 'scrolling',
      message: 'Capturando a apresentacao...',
      percent: 15,
      detail:
        scrollableHeight <= 0
          ? 'A pagina cabe inteira na tela; nao ha scroll a fazer.'
          : `Altura rolavel: ${scrollableHeight}px`,
    });

    /*
     * A captura usa o screencast do Chrome, que recebe os quadros direto do
     * compositor do navegador. E o unico modo que registra ao mesmo tempo as
     * animacoes da pagina e o conteudo de iframes de outro dominio, como
     * mapas e players.
     */
    const capture = await captureFrames(page, {
      context: session.context,
      framesDir,
      fps: options.fps,
      scrollSeconds: scrollDuration,
      introSeconds: options.introPause,
      outroSeconds: options.outroPause,
      distance: scrollableHeight,
      onProgress: (percent, detail) => {
        reporter({
          stage: 'scrolling',
          message: 'Capturando a apresentacao...',
          percent,
          detail,
        });
      },
    });

    frameCount = capture.frameCount;
    framesPattern = capture.pattern;
    // A taxa real depende de quantos quadros o navegador conseguiu desenhar.
    capturedSeconds = options.introPause + scrollDuration + options.outroPause;
  } finally {
    // Fecha sempre, inclusive em caso de erro, para nao deixar processos vivos.
    await closeBrowser(session);
  }

  if (frameCount === 0) {
    throw new AppError(
      'Nenhum quadro foi capturado.',
      'Tente gravar novamente. Se persistir, verifique se o site abre normalmente no navegador.',
    );
  }

  return {
    framesPattern,
    frameCount,
    width: session.videoWidth,
    height: session.videoHeight,
    /*
     * Taxa real da captura.
     *
     * O screencast entrega quadros conforme o navegador desenha, e nao em um
     * ritmo fixo. Informar a taxa medida faz o video ter a mesma duracao da
     * apresentacao e o movimento sair na velocidade correta.
     */
    fps: measuredFps(frameCount, capturedSeconds),
  };
}
