import path from 'node:path';
import { recordPage } from './recorder/recordPage.js';
import { composeVertical } from './video/composeVertical.js';
import { assertFfmpegAvailable, probeVideo } from './video/ffmpeg.js';
import { OUTPUT_HEIGHT, OUTPUT_WIDTH, type RecordOptions } from './types.js';
import { createTempDir, removeTempDir } from './utils/paths.js';
import { silentReporter, type ProgressReporter } from './progress.js';

/** Resultado de uma gravacao concluida. */
export interface RecordResult {
  /** Caminho do MP4 final. */
  output: string;
  /** Pasta onde o arquivo foi salvo. */
  folder: string;
  width: number;
  height: number;
  /** Duracao em segundos. */
  duration: number;
}

/**
 * Executa o fluxo completo: capturar o site e exportar o MP4 vertical.
 *
 * Esta e a API usada tanto pela CLI quanto pela interface grafica. Todo o
 * progresso e informado pelo `reporter`, sem escrever no terminal.
 */
export async function record(
  options: RecordOptions,
  reporter: ProgressReporter = silentReporter,
): Promise<RecordResult> {
  reporter({ stage: 'starting', message: 'Preparando...', percent: 0 });

  // Falha cedo se o FFmpeg nao existir, antes de gastar tempo gravando.
  await assertFfmpegAvailable();

  const tempDir = await createTempDir();

  try {
    const capture = await recordPage(options, tempDir, reporter);

    reporter({
      stage: 'composing',
      message: `Montando o video vertical ${OUTPUT_WIDTH}x${OUTPUT_HEIGHT}...`,
      percent: 85,
    });

    await composeVertical({
      framesPattern: capture.framesPattern,
      sourceWidth: capture.width,
      sourceHeight: capture.height,
      outputPath: options.output,
      mode: options.mode,
      // Taxa em que os quadros foram capturados, para o ritmo ficar correto.
      inputFps: capture.fps,
      // Taxa do arquivo final, normalizada para reproducao suave.
      fps: options.fps,
      background: options.background,
    });

    const info = await probeVideo(options.output);

    reporter({
      stage: 'done',
      message: 'Video pronto.',
      percent: 100,
      detail: `${info.width}x${info.height} | ${info.duration.toFixed(1)}s | ${options.fps} fps`,
    });

    return {
      output: options.output,
      folder: path.dirname(options.output),
      width: info.width,
      height: info.height,
      duration: info.duration,
    };
  } finally {
    if (!options.keepTemp) {
      await removeTempDir(tempDir);
    }
  }
}
