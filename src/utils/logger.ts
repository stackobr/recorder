/**
 * Log simples e legivel para o terminal.
 *
 * As cores sao desativadas automaticamente quando a saida nao e um terminal
 * ou quando a variavel de ambiente NO_COLOR esta definida.
 */

const useColor = process.stdout.isTTY === true && !process.env['NO_COLOR'];

function paint(code: string, text: string): string {
  return useColor ? `[${code}m${text}[0m` : text;
}

const dim = (text: string) => paint('2', text);
const bold = (text: string) => paint('1', text);
const blue = (text: string) => paint('36', text);
const green = (text: string) => paint('32', text);
const yellow = (text: string) => paint('33', text);
const red = (text: string) => paint('31', text);

/** Etapa atual do processo. */
export function step(message: string): void {
  console.log(`${blue('>')} ${message}`);
}

/** Informacao secundaria, com menos destaque. */
export function info(message: string): void {
  console.log(`  ${dim(message)}`);
}

/** Etapa concluida com sucesso. */
export function success(message: string): void {
  console.log(`${green('OK')} ${message}`);
}

/** Aviso: algo fora do ideal, mas o processo continua. */
export function warn(message: string): void {
  console.warn(`${yellow('!')} ${message}`);
}

/** Erro: o processo nao pode continuar. */
export function error(message: string): void {
  console.error(`${red('X')} ${message}`);
}

/** Titulo destacado. */
export function title(message: string): void {
  console.log(`\n${bold(message)}`);
}

/** Linha em branco. */
export function blank(): void {
  console.log('');
}

export const colors = { dim, bold, blue, green, yellow, red };
