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
  // Proporcao de computador (16:10), suficiente para ativar layouts desktop.
  desktop: { width: 1440, height: 900 },
  // Proporcao 9:16, igual a do video final, para o layout mobile preencher a
  // tela inteira sem tarjas. A largura de 540px e o dobro de um celular comum:
  // como o Playwright grava em pixels CSS, um viewport maior significa um
  // video bruto maior e, portanto, mais nitido ao ser ampliado ate 1080.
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
  desktop: 1,
  mobile: 2,
};

/** User agent usado no modo mobile para que o site sirva a versao mobile real. */
export const MOBILE_USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 ' +
  '(KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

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

/** Resultado da captura bruta feita pelo Playwright. */
export interface RawCapture {
  /** Caminho do arquivo .webm gerado pelo Playwright. */
  videoPath: string;
  /** Largura real do video bruto, em pixels. */
  width: number;
  /** Altura real do video bruto, em pixels. */
  height: number;
}
