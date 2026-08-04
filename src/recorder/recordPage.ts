import type { Page } from 'playwright';
import { closeBrowser, launchBrowser } from './browser.js';
import {
  getScrollableHeight,
  resolveScrollDuration,
  smoothScrollToBottom,
} from './scroll.js';
import type { RawCapture, RecordOptions } from '../types.js';
import { AppError, describeError } from '../utils/errors.js';
import * as log from '../utils/logger.js';

/** Tempo maximo de espera pelo carregamento inicial da pagina. */
const NAVIGATION_TIMEOUT_MS = 60_000;

/** Tempo maximo de espera pela estabilizacao da rede apos o carregamento. */
const NETWORK_IDLE_TIMEOUT_MS = 15_000;

/** Pausa em milissegundos. */
function wait(seconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, seconds * 1000));
}

/**
 * Navega ate a URL e espera a pagina ficar pronta para gravar.
 *
 * Usamos `domcontentloaded` como condicao principal porque muitos sites mantem
 * conexoes abertas (analytics, chat, video) que nunca deixariam a rede ociosa.
 * Depois tentamos esperar `networkidle`, mas sem falhar caso nao aconteca.
 */
async function openPage(page: Page, url: string): Promise<void> {
  try {
    await page.goto(url, {
      waitUntil: 'domcontentloaded',
      timeout: NAVIGATION_TIMEOUT_MS,
    });
  } catch (error) {
    throw new AppError(
      `Nao foi possivel abrir "${url}": ${describeError(error)}`,
      'Verifique sua conexao, se o endereco esta correto e se o site esta no ar.',
    );
  }

  try {
    await page.waitForLoadState('networkidle', { timeout: NETWORK_IDLE_TIMEOUT_MS });
  } catch {
    // Normal em sites com conexoes persistentes. A gravacao continua.
    log.info('A rede continuou ativa; seguindo com a gravacao.');
  }
}

/**
 * Prepara a pagina para uma gravacao limpa.
 *
 * Esconde as barras de rolagem e garante que o scroll comece do topo, sem
 * alterar cores, fontes ou layout do site.
 */
async function preparePage(page: Page): Promise<void> {
  await page.addStyleTag({
    content: `
      /* Esconde a barra de rolagem sem mudar o layout do site. */
      ::-webkit-scrollbar { width: 0 !important; height: 0 !important; }
      html { scrollbar-width: none !important; }
      /* Neutraliza scroll-behavior: smooth do site, que brigaria com o nosso. */
      html, body { scroll-behavior: auto !important; }
    `,
  });

  await dismissOverlays(page);
  await unlockScroll(page);

  await page.evaluate(() => window.scrollTo(0, 0));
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
async function dismissOverlays(page: Page): Promise<void> {
  const selectors = [
    '[aria-label="Close" i]',
    '[aria-label="Fechar" i]',
    '[aria-label="Dismiss" i]',
    'button[id*="close" i]',
    'button[class*="close" i]',
    'button[id*="accept" i]',
    'button[class*="accept" i]',
    '#onetrust-accept-btn-handler',
    '.cc-dismiss',
  ];

  for (const selector of selectors) {
    try {
      const element = page.locator(selector).first();
      if (await element.isVisible({ timeout: 500 })) {
        await element.click({ timeout: 2000, noWaitAfter: true });
        log.info('Aviso sobreposto fechado.');
        // Um clique costuma bastar; evitamos fechar algo do proprio site.
        return;
      }
    } catch {
      // Seletor ausente ou nao clicavel: tenta o proximo.
    }
  }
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
export async function recordPage(options: RecordOptions, tempDir: string): Promise<RawCapture> {
  const session = await launchBrowser({
    mode: options.mode,
    videoDir: tempDir,
    headed: options.headed,
  });

  let videoPath: string;

  try {
    const page = await session.context.newPage();
    page.setDefaultTimeout(NAVIGATION_TIMEOUT_MS);

    log.step(`Abrindo o site em modo ${options.mode}...`);
    await openPage(page, options.url);

    await preparePage(page);

    log.step(`Aguardando ${options.introPause}s para o site estabilizar...`);
    await wait(options.introPause);

    const scrollableHeight = await getScrollableHeight(page);
    const scrollDuration = resolveScrollDuration(scrollableHeight, {
      ...(options.duration !== undefined ? { duration: options.duration } : {}),
      speed: options.speed,
    });

    if (scrollableHeight <= 0) {
      log.warn('A pagina cabe inteira na tela; nao ha scroll a fazer.');
    } else {
      log.info(`Altura rolavel: ${scrollableHeight}px`);
    }

    log.step(`Gravando scroll suave (${scrollDuration.toFixed(1)}s)...`);
    await smoothScrollToBottom(page, scrollDuration);

    log.step(`Pausa final de ${options.outroPause}s...`);
    await wait(options.outroPause);

    const video = page.video();
    if (!video) {
      throw new AppError(
        'O navegador nao gerou o arquivo de gravacao.',
        'Tente rodar novamente. Se persistir, reinstale o Chromium com "npx playwright install chromium".',
      );
    }

    // O caminho e resolvido antes do fechamento, mas o arquivo so fica
    // completo depois que o contexto e fechado.
    videoPath = await video.path();
  } finally {
    // Fecha sempre, inclusive em caso de erro, para nao deixar processos vivos.
    await closeBrowser(session);
  }

  return {
    videoPath,
    width: session.videoWidth,
    height: session.videoHeight,
  };
}
