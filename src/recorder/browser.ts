import { chromium, type Browser, type BrowserContext } from 'playwright';
import {
  DEVICE_SCALE_FACTOR,
  MOBILE_USER_AGENT,
  VIEWPORTS,
  type CaptureMode,
} from '../types.js';
import { AppError, describeError } from '../utils/errors.js';

export interface BrowserSession {
  browser: Browser;
  context: BrowserContext;
  /** Largura do video bruto que o Playwright vai gravar. */
  videoWidth: number;
  /** Altura do video bruto que o Playwright vai gravar. */
  videoHeight: number;
}

export interface LaunchOptions {
  mode: CaptureMode;
  /** Pasta onde o Playwright salva o video bruto. */
  videoDir: string;
  /** Abre a janela do navegador de forma visivel. */
  headed: boolean;
}

/**
 * Abre o Chromium com o viewport correspondente ao modo de captura.
 *
 * O video bruto e gravado no tamanho do viewport multiplicado pelo device scale
 * factor, para que a ampliacao ate 1080 de largura mantenha nitidez.
 */
export async function launchBrowser(options: LaunchOptions): Promise<BrowserSession> {
  const { mode, videoDir, headed } = options;
  const viewport = VIEWPORTS[mode];
  const scale = DEVICE_SCALE_FACTOR[mode];

  // O Playwright grava o video no tamanho do viewport em pixels CSS: o
  // deviceScaleFactor melhora a nitidez da renderizacao, mas nao aumenta o
  // tamanho do quadro. Por isso o video bruto tem exatamente o tamanho do
  // viewport, e a ampliacao ate 1080x1920 fica por conta do FFmpeg.
  const videoWidth = viewport.width;
  const videoHeight = viewport.height;

  let browser: Browser;
  try {
    browser = await chromium.launch({
      headless: !headed,
      args: [
        // Esconde a faixa "Chrome esta sendo controlado por software de teste".
        '--disable-blink-features=AutomationControlled',
        // Evita que abas em segundo plano tenham animacoes suspensas.
        '--disable-backgrounding-occluded-windows',
        '--disable-renderer-backgrounding',
        // Forca o mesmo comportamento de rolagem em qualquer maquina.
        '--disable-features=CalculateNativeWinOcclusion',
        '--hide-scrollbars',
      ],
    });
  } catch (error) {
    throw new AppError(
      `Nao foi possivel abrir o navegador Chromium: ${describeError(error)}`,
      'Rode "npx playwright install chromium" para instalar o navegador.',
    );
  }

  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: scale,
    isMobile: mode === 'mobile',
    hasTouch: mode === 'mobile',
    ...(mode === 'mobile' ? { userAgent: MOBILE_USER_AGENT } : {}),
    // Mantem o visual original do site: nunca forcamos dark mode.
    colorScheme: 'light',
    recordVideo: {
      dir: videoDir,
      size: { width: videoWidth, height: videoHeight },
    },
  });

  return { browser, context, videoWidth, videoHeight };
}

/**
 * Fecha o contexto e o navegador com seguranca.
 *
 * O contexto precisa ser fechado antes do navegador para que o Playwright
 * finalize a gravacao e grave o arquivo de video no disco.
 */
export async function closeBrowser(session: BrowserSession): Promise<void> {
  try {
    await session.context.close();
  } finally {
    await session.browser.close();
  }
}
