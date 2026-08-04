import { chromium, type Browser, type BrowserContext } from 'playwright';
import {
  DESKTOP_USER_AGENT,
  DEVICE_SCALE_FACTOR,
  MOBILE_USER_AGENT,
  VIEWPORTS,
  type CaptureMode,
} from '../types.js';
import { AppError, describeError } from '../utils/errors.js';

export interface BrowserSession {
  browser: Browser;
  context: BrowserContext;
  /** Largura de cada quadro capturado, em pixels CSS. */
  videoWidth: number;
  /** Altura de cada quadro capturado, em pixels CSS. */
  videoHeight: number;
}

export interface LaunchOptions {
  mode: CaptureMode;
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
  const { mode, headed } = options;
  const viewport = VIEWPORTS[mode];
  const scale = DEVICE_SCALE_FACTOR[mode];

  /*
   * O video bruto tem exatamente o tamanho do viewport em pixels CSS.
   *
   * O `deviceScaleFactor` aumenta a densidade com que a pagina e desenhada,
   * deixando textos e bordas mais definidos, mas nao muda o tamanho do
   * quadro gravado. Pedir um quadro maior que o viewport faz o Playwright
   * desenhar a pagina em um canto e preencher o resto com cinza.
   */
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
    userAgent: mode === 'mobile' ? MOBILE_USER_AGENT : DESKTOP_USER_AGENT,
    // Mantem o visual original do site: nunca forcamos dark mode.
    colorScheme: 'light',
    // Sites em portugues respondem melhor a um idioma declarado.
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    /*
     * Concede as permissoes que widgets costumam pedir.
     *
     * Mapas pedem localizacao ao carregar. Quando o navegador nega, muitos
     * exibem "Nao foi possivel carregar as informacoes" no lugar do mapa, e
     * era isso que aparecia no video. Conceder de antemao evita o dialogo e
     * deixa o widget carregar normalmente.
     */
    permissions: ['geolocation'],
    // Coordenadas de Sao Paulo, para mapas que centralizam no usuario.
    geolocation: { latitude: -23.5505, longitude: -46.6333 },
    /*
     * Cabecalhos que um navegador comum sempre envia.
     *
     * Sites com protecao anti-bot comparam esses cabecalhos com o user agent:
     * a ausencia deles denuncia automacao e a conexao e recusada com
     * "Access Denied" antes mesmo da pagina carregar.
     */
    extraHTTPHeaders: {
      'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
      /*
       * Nao forcamos os cabecalhos `Sec-Ch-Ua` nem `Upgrade-Insecure-Requests`.
       *
       * Eles seriam enviados em toda requisicao, inclusive nas chamadas de
       * API que os widgets fazem por baixo dos panos. As APIs do Google
       * recusam requisicoes com esses cabecalhos duplicados ou inconsistentes
       * e devolvem erro de rede, o que deixava o mapa sem carregar nenhum
       * tile. O proprio Chromium ja envia esses cabecalhos corretamente.
       */
    },
    /*
     * Sem `recordVideo`: a captura e feita quadro a quadro por screenshots.
     *
     * O gravador embutido do Chromium nao registra o conteudo de iframes de
     * outro dominio, entao mapas e players sairiam como area cinza no video.
     */
  });

  /*
   * Remove os rastros de automacao que os sites checam via JavaScript.
   *
   * `navigator.webdriver` fica true em navegadores controlados e e o sinal
   * mais usado para bloquear robos. Tambem preenchemos plugins e idiomas,
   * que ficam vazios no modo automatizado e denunciam a origem.
   */
  await context.addInitScript(`
    (function () {
      Object.defineProperty(navigator, 'webdriver', { get: function () { return undefined; } });
      Object.defineProperty(navigator, 'languages', {
        get: function () { return ['pt-BR', 'pt', 'en']; }
      });
      Object.defineProperty(navigator, 'plugins', {
        get: function () { return [1, 2, 3, 4, 5]; }
      });
      // Alguns detectores procuram por estas marcas deixadas por automacao.
      delete window.cdc_adoQpoasnfa76pfcZLmcfl_Array;
      delete window.cdc_adoQpoasnfa76pfcZLmcfl_Promise;
      delete window.cdc_adoQpoasnfa76pfcZLmcfl_Symbol;
    })()
  `);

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
