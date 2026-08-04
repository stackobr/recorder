import { mkdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppError } from './errors.js';

/** Raiz do projeto, resolvida a partir da localizacao deste arquivo. */
export const PROJECT_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
);

/** Pasta padrao para os videos finais. */
export const OUTPUT_DIR = path.join(PROJECT_ROOT, 'output');

/** Pasta para arquivos temporarios de captura. */
export const TMP_DIR = path.join(PROJECT_ROOT, 'tmp');

/** Cria uma pasta, incluindo as pastas pai, se ainda nao existir. */
export async function ensureDir(dir: string): Promise<void> {
  await mkdir(dir, { recursive: true });
}

/**
 * Cria uma pasta temporaria exclusiva para uma gravacao.
 *
 * @returns O caminho absoluto da pasta criada.
 */
export async function createTempDir(): Promise<string> {
  const unique = `capture-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const dir = path.join(TMP_DIR, unique);
  await ensureDir(dir);
  return dir;
}

/** Remove uma pasta temporaria, ignorando erros de limpeza. */
export async function removeTempDir(dir: string): Promise<void> {
  try {
    await rm(dir, { recursive: true, force: true });
  } catch {
    // A limpeza e best-effort: falhar aqui nao deve quebrar a gravacao.
  }
}

/**
 * Resolve o caminho final do video e garante que a pasta de destino exista.
 *
 * @param output Caminho informado pelo usuario, relativo ou absoluto.
 * @returns O caminho absoluto do arquivo final.
 */
export async function resolveOutputPath(output: string): Promise<string> {
  const absolute = path.isAbsolute(output)
    ? output
    : path.resolve(process.cwd(), output);

  if (path.extname(absolute).toLowerCase() !== '.mp4') {
    throw new AppError(
      `O arquivo de saida precisa terminar em .mp4 (recebido: "${path.basename(absolute)}").`,
      'Exemplo: --output ./output/meu-video.mp4',
    );
  }

  const dir = path.dirname(absolute);
  try {
    await ensureDir(dir);
  } catch {
    throw new AppError(
      `Nao foi possivel criar a pasta de saida "${dir}".`,
      'Verifique se o caminho esta correto e se voce tem permissao de escrita.',
    );
  }

  return absolute;
}

/** Indica se um caminho existe no disco. */
export function pathExists(target: string): boolean {
  return existsSync(target);
}
