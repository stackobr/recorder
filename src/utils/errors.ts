/**
 * Erro esperado do aplicativo.
 *
 * Erros deste tipo sao mostrados ao usuario como uma mensagem amigavel,
 * sem stack trace. Qualquer outro erro e tratado como falha inesperada.
 */
export class AppError extends Error {
  /** Sugestao opcional de como resolver o problema. */
  readonly hint?: string;

  constructor(message: string, hint?: string) {
    super(message);
    this.name = 'AppError';
    this.hint = hint;
  }
}

/** Converte um valor desconhecido capturado em `catch` para texto legivel. */
export function describeError(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return String(error);
}
