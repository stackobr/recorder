import { OUTPUT_HEIGHT, OUTPUT_WIDTH, type CaptureMode } from '../types.js';
import { runFfmpeg } from './ffmpeg.js';

export interface ComposeOptions {
  /**
   * Sequencia de quadros capturados, no padrao aceito pelo FFmpeg
   * (por exemplo `.../frame-%06d.jpg`).
   */
  framesPattern: string;
  /** Largura de cada quadro capturado, em pixels. */
  sourceWidth: number;
  /** Altura de cada quadro capturado, em pixels. */
  sourceHeight: number;
  /** Caminho do MP4 final. */
  outputPath: string;
  /** Modo de captura, que define o enquadramento dentro do video vertical. */
  mode: CaptureMode;
  /**
   * Taxa em que os quadros foram capturados.
   *
   * O navegador entrega quadros conforme desenha, entao esta taxa raramente
   * e redonda. Informa-la faz o video ter a duracao certa.
   */
  inputFps: number;
  /** Frames por segundo do arquivo final. */
  fps: number;
  /** Cor de fundo das margens. */
  background: string;
}

/**
 * Calcula o tamanho da captura dentro do canvas 1080x1920.
 *
 * A captura e ampliada ate ocupar toda a largura do video, que e o que faz o
 * site aparecer grande e legivel em uma tela de celular. A proporcao original
 * e sempre preservada: o video nunca e esticado nem distorcido.
 *
 * No modo mobile o viewport ja usa a proporcao 9:16, entao a captura preenche
 * a tela inteira. No modo desktop, mais largo, sobra margem em cima e embaixo,
 * criando o enquadramento de apresentacao.
 *
 * As dimensoes sao arredondadas para numeros pares porque o codec H.264 com
 * pixel format yuv420p exige isso.
 */
export function calculateScaledSize(
  sourceWidth: number,
  sourceHeight: number,
): { width: number; height: number } {
  const aspect = sourceWidth / sourceHeight;

  // Ajusta pela largura total e reduz apenas se a altura estourar o canvas.
  let width = OUTPUT_WIDTH;
  let height = width / aspect;

  if (height > OUTPUT_HEIGHT) {
    height = OUTPUT_HEIGHT;
    width = height * aspect;
  }

  const toEven = (value: number): number => {
    const rounded = Math.round(value);
    return rounded % 2 === 0 ? rounded : rounded - 1;
  };

  return { width: toEven(width), height: toEven(height) };
}

/**
 * Monta o video vertical final 1080x1920 a partir da captura bruta.
 *
 * O que fazemos:
 * - Redimensionamos a captura preservando a proporcao original.
 * - Centralizamos sobre um fundo neutro.
 * - Exportamos em H.264 / MP4 com qualidade alta.
 *
 * O que nao fazemos, por decisao de produto: nenhuma alteracao de cor, filtro,
 * marca ou identidade visual do app sobre a gravacao do usuario.
 */
export async function composeVertical(options: ComposeOptions): Promise<void> {
  const { framesPattern, sourceWidth, sourceHeight, outputPath, inputFps, fps, background } =
    options;

  const scaled = calculateScaledSize(sourceWidth, sourceHeight);

  // Filtro de video:
  //   scale  -> redimensiona preservando proporcao, com algoritmo de alta qualidade
  //   pad    -> centraliza sobre o canvas 1080x1920 preenchendo o resto com o fundo
  //   format -> yuv420p garante compatibilidade com players e redes sociais
  const filter = [
    `scale=${scaled.width}:${scaled.height}:flags=lanczos`,
    `pad=${OUTPUT_WIDTH}:${OUTPUT_HEIGHT}:(ow-iw)/2:(oh-ih)/2:color=${background}`,
    // Normaliza para a taxa final, interpolando a partir da taxa capturada.
    `fps=${fps}`,
    'format=yuv420p',
  ].join(',');

  const args = [
    '-y',
    /*
     * Le a sequencia de quadros capturados.
     *
     * Cada arquivo e um quadro do video, e a taxa informada aqui define o
     * ritmo: como o movimento foi calculado quadro a quadro na captura, o
     * resultado sai perfeitamente regular.
     */
    '-framerate',
    inputFps.toFixed(4),
    '-i',
    framesPattern,
    '-vf',
    filter,
    '-c:v',
    'libx264',
    /*
     * Qualidade de apresentacao.
     *
     * `slow` analisa melhor cada quadro e rende mais qualidade no mesmo
     * tamanho de arquivo. CRF 17 e praticamente sem perda visual: textos
     * pequenos e bordas finas de interface, que sao o conteudo tipico
     * destes videos, nao ganham o borrao tipico da compressao.
     */
    /*
     * `veryslow` analisa cada quadro com o maximo de cuidado, e CRF 14 e
     * qualidade visualmente sem perda: nem textos pequenos nem bordas finas
     * de interface ganham o borrao tipico da compressao.
     */
    '-preset',
    'veryslow',
    '-crf',
    '14',
    // Otimiza a compressao para conteudo de tela, com areas chapadas e
    // bordas nitidas, em vez de cena filmada.
    '-tune',
    'stillimage',
    // Melhora a compatibilidade com players de redes sociais.
    '-profile:v',
    'high',
    '-level',
    '4.2',
    /*
     * Marca o espaco de cor como BT.709, o padrao de video HD.
     *
     * Sem essa marcacao, players e redes sociais adivinham a interpretacao
     * das cores e o video pode aparecer lavado ou saturado demais, diferente
     * do site original.
     */
    '-colorspace',
    'bt709',
    '-color_primaries',
    'bt709',
    '-color_trc',
    'bt709',
    // Permite que o video comece a tocar antes do download completo.
    '-movflags',
    '+faststart',
    // A captura do Playwright nao tem audio.
    '-an',
    outputPath,
  ];

  await runFfmpeg(args);
}
