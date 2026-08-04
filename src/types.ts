/**
 * Tipos compartilhados do Site Story Recorder.
 */

/** Modo de captura escolhido pelo usuario. Muda apenas como o site e aberto. */
export type CaptureMode = 'desktop' | 'mobile';

/** Presets de velocidade do scroll. */
export type ScrollSpeed = 'slow' | 'medium' | 'fast';

/** Resolucao final do video. Sempre vertical, sempre 1080x1920. */
export const OUTPUT_WIDTH = 1080;
export const OUTPUT_HEIGHT = 1920;

/** Viewports usados para abrir o site em cada modo de captura. */
export const VIEWPORTS: Record<CaptureMode, { width: number; height: number }> = {
  /*
   * Largura de computador, para o site servir o layout desktop, mas com
   * altura em 9:16 para preencher o video vertical inteiro.
   *
   * 1080 de largura passa de qualquer breakpoint desktop comum (a maioria
   * fica entre 992px e 1024px), entao o site abre como computador. A altura
   * de 1920 faz a captura ocupar 100% da tela, sem tarjas e sem cortes.
   */
  desktop: { width: 1080, height: 1920 },
  /*
   * Proporcao 9:16, igual a do video final, para o layout mobile preencher
   * a tela inteira sem tarjas.
   *
   * 540px e a largura de um celular grande em pixels CSS, o que faz o site
   * servir o layout mobile real. Como o quadro gravado acompanha o viewport,
   * a captura sai em 540x960 e e ampliada para 1080x1920 na exportacao; a
   * densidade de 2x garante que essa ampliacao nao perca definicao.
   */
  mobile: { width: 540, height: 960 },
};

/**
 * Device scale factor por modo.
 *
 * Aumenta a densidade de renderizacao para que textos e imagens fiquem nitidos
 * depois da ampliacao feita pelo FFmpeg. Nao altera o tamanho do quadro
 * gravado, que sempre segue o viewport em pixels CSS.
 */
export const DEVICE_SCALE_FACTOR: Record<CaptureMode, number> = {
  /*
   * Renderiza em duas vezes a densidade e reduz na exportacao.
   *
   * Cada pixel do video final passa a ser a media de quatro pixels
   * renderizados, o que elimina serrilhado em textos, bordas e icones. E o
   * mesmo principio do supersampling usado em cinema e em jogos: e o que da
   * a nitidez de imagem capturada por camera profissional.
   */
  desktop: 2,
  mobile: 2,
};

/**
 * User agent usado no modo mobile.
 *
 * Anunciamos Chrome para Android, e nao Safari para iPhone: o motor por tras
 * e o Chromium, e sites com protecao anti-bot comparam o user agent com as
 * caracteristicas reais do navegador. Dizer "Safari" rodando sobre Chromium
 * e uma contradicao que denuncia automacao e leva ao bloqueio.
 */
export const MOBILE_USER_AGENT =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

/**
 * User agent usado no modo desktop.
 *
 * O Chromium do Playwright anuncia "HeadlessChrome" por padrao, o que faz
 * sites com protecao anti-bot recusarem a conexao. Anunciar um Chrome comum
 * do Windows evita esse bloqueio.
 */
export const DESKTOP_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

/** Pixels por segundo de scroll em cada preset de velocidade. */
export const SPEED_PIXELS_PER_SECOND: Record<ScrollSpeed, number> = {
  slow: 220,
  medium: 380,
  fast: 600,
};

/** Opcoes completas de uma gravacao, ja validadas e com defaults aplicados. */
export interface RecordOptions {
  /** URL do site a ser gravado. */
  url: string;
  /** Modo de captura: desktop ou mobile. */
  mode: CaptureMode;
  /** Caminho absoluto do arquivo MP4 final. */
  output: string;
  /** Duracao total desejada do scroll, em segundos. Sobrepoe a velocidade. */
  duration?: number;
  /** Preset de velocidade do scroll, usado quando nao ha duracao fixa. */
  speed: ScrollSpeed;
  /** Frames por segundo do video final. */
  fps: number;
  /** Pausa no inicio, antes do scroll comecar (segundos). */
  introPause: number;
  /** Pausa no final, depois do scroll terminar (segundos). */
  outroPause: number;
  /** Cor de fundo das margens do video vertical. */
  background: string;
  /** Mostra a janela do navegador durante a gravacao. */
  headed: boolean;
  /** Mantem os arquivos temporarios apos a exportacao. */
  keepTemp: boolean;
}

/** Resultado da captura, feita quadro a quadro por screenshots. */
export interface RawCapture {
  /** Padrao dos arquivos de quadro, aceito pelo FFmpeg. */
  framesPattern: string;
  /** Quantidade de quadros capturados. */
  frameCount: number;
  /** Largura de cada quadro, em pixels. */
  width: number;
  /** Altura de cada quadro, em pixels. */
  height: number;
  /**
   * Taxa real de quadros da captura.
   *
   * O navegador entrega os quadros conforme consegue desenhar, e nao em um
   * ritmo fixo. Montar o video com a taxa medida faz a duracao final bater
   * com a da apresentacao.
   */
  fps: number;
}

