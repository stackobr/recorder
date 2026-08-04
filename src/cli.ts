#!/usr/bin/env node
import path from 'node:path';
import { parseArgsAsync, HELP_TEXT } from './cliOptions.js';
import { recordPage } from './recorder/recordPage.js';
import { composeVertical } from './video/composeVertical.js';
import { assertFfmpegAvailable, probeVideo } from './video/ffmpeg.js';
import { OUTPUT_HEIGHT, OUTPUT_WIDTH } from './types.js';
import { AppError, describeError } from './utils/errors.js';
import { createTempDir, removeTempDir } from './utils/paths.js';
import * as log from './utils/logger.js';

/** Executa o fluxo completo: capturar o site e exportar o MP4 vertical. */
async function main(argv: string[]): Promise<void> {
  const parsed = await parseArgsAsync(argv);

  if (parsed.kind === 'help') {
    console.log(HELP_TEXT);
    return;
  }

  const options = parsed.options;

  log.title('Site Story Recorder');
  log.info(`Site:   ${options.url}`);
  log.info(`Modo:   ${options.mode}`);
  log.info(`Saida:  ${options.output}`);
  log.blank();

  // Falha cedo se o FFmpeg nao existir, antes de gastar tempo gravando.
  await assertFfmpegAvailable();

  const tempDir = await createTempDir();

  try {
    const capture = await recordPage(options, tempDir);

    log.step('Montando o video vertical 1080x1920...');
    await composeVertical({
      inputPath: capture.videoPath,
      outputPath: options.output,
      mode: options.mode,
      fps: options.fps,
      background: options.background,
    });

    // Confirma que a saida realmente ficou no formato prometido.
    const finalInfo = await probeVideo(options.output);
    if (finalInfo.width !== OUTPUT_WIDTH || finalInfo.height !== OUTPUT_HEIGHT) {
      log.warn(
        `O video final ficou em ${finalInfo.width}x${finalInfo.height}, ` +
          `e nao em ${OUTPUT_WIDTH}x${OUTPUT_HEIGHT}.`,
      );
    }

    log.blank();
    log.success(`Video pronto: ${options.output}`);
    log.info(`${finalInfo.width}x${finalInfo.height} | ${finalInfo.duration.toFixed(1)}s | ${options.fps} fps`);
    log.info(`Pasta: ${path.dirname(options.output)}`);
  } finally {
    if (options.keepTemp) {
      log.info(`Arquivos temporarios mantidos em: ${tempDir}`);
    } else {
      await removeTempDir(tempDir);
    }
  }
}

main(process.argv.slice(2)).catch((error: unknown) => {
  log.blank();

  if (error instanceof AppError) {
    // Erro esperado: mensagem amigavel, sem stack trace.
    log.error(error.message);
    if (error.hint) log.info(error.hint);
  } else {
    log.error(`Erro inesperado: ${describeError(error)}`);
    log.info('Se o problema continuar, abra uma issue no GitHub com esta mensagem.');
    if (error instanceof Error && error.stack) {
      console.error(log.colors.dim(error.stack));
    }
  }

  process.exitCode = 1;
});
