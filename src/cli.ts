#!/usr/bin/env node
import { parseArgsAsync, HELP_TEXT } from './cliOptions.js';
import { record } from './record.js';
import type { ProgressEvent } from './progress.js';
import { AppError, describeError } from './utils/errors.js';
import * as log from './utils/logger.js';

/** Mostra o progresso do motor no terminal. */
function reportToTerminal(event: ProgressEvent): void {
  // A etapa de scroll emite eventos a cada meio segundo para a barra da
  // interface grafica; no terminal isso viraria spam, entao e ignorada.
  if (event.stage === 'scrolling' && event.detail?.endsWith('restantes')) {
    return;
  }

  if (event.stage === 'done') {
    log.blank();
    log.success(event.message);
    if (event.detail) log.info(event.detail);
    return;
  }

  log.step(event.message);
  if (event.detail) log.info(event.detail);
}

/** Executa o fluxo completo a partir dos argumentos da linha de comando. */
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

  const result = await record(options, reportToTerminal);

  log.info(`Pasta: ${result.folder}`);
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
