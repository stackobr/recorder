import { OUTPUT_HEIGHT, OUTPUT_WIDTH, type CaptureMode } from '../types.js';
import { probeVideo, runFfmpeg } from './ffmpeg.js';
import * as log from '../utils/logger.js';

export interface ComposeOptions {
  /** Caminho do video bruto gerado pelo Playwright (.webm). */
  inputPath: string;
  /** Caminho do MP4 final. */
  outputPath: string;
  /** Modo de captura, que define o enquadramento dentro do video vertical. */
  mode: CaptureMode;
  /** Frames por segundo do video final. */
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
  const { inputPath, outputPath, mode, fps, background } = options;

  const info = await probeVideo(inputPath);
  const scaled = calculateScaledSize(info.width, info.height);

  log.info(`Captura bruta: ${info.width}x${info.height} (${info.duration.toFixed(1)}s)`);
  log.info(`Enquadramento final: ${scaled.width}x${scaled.height} em ${OUTPUT_WIDTH}x${OUTPUT_HEIGHT}`);

  // Filtro de video:
  //   scale  -> redimensiona preservando proporcao, com algoritmo de alta qualidade
  //   pad    -> centraliza sobre o canvas 1080x1920 preenchendo o resto com o fundo
  //   fps    -> normaliza a taxa de quadros
  //   format -> yuv420p garante compatibilidade com players e redes sociais
  const filter = [
    `scale=${scaled.width}:${scaled.height}:flags=lanczos`,
    `pad=${OUTPUT_WIDTH}:${OUTPUT_HEIGHT}:(ow-iw)/2:(oh-ih)/2:color=${background}`,
    `fps=${fps}`,
    'format=yuv420p',
  ].join(',');

  const args = [
    '-y',
    '-i',
    inputPath,
    '-vf',
    filter,
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '20',
    // Melhora a compatibilidade com players de redes sociais.
    '-profile:v',
    'high',
    '-level',
    '4.1',
    // Permite que o video comece a tocar antes do download completo.
    '-movflags',
    '+faststart',
    // A captura do Playwright nao tem audio.
    '-an',
    outputPath,
  ];

  await runFfmpeg(args);
}
