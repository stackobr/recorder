import { spawn } from 'node:child_process';
import ffmpegStatic from 'ffmpeg-static';
import ffprobeStatic from 'ffprobe-static';
import { AppError, describeError } from '../utils/errors.js';
import { pathExists } from '../utils/paths.js';
import { resolveBinary } from '../utils/runtimePaths.js';

/**
 * Caminho do binario do FFmpeg.
 *
 * Preferimos o binario empacotado pelo `ffmpeg-static`, para que o usuario nao
 * precise instalar nada manualmente. Se ele nao estiver disponivel, caimos para
 * o `ffmpeg` do PATH do sistema.
 */
export function resolveFfmpegPath(): string {
  const bundled = resolveBinary(ffmpegStatic as unknown as string | null);
  if (bundled) return bundled;
  return 'ffmpeg';
}

/** Caminho do binario do FFprobe, seguindo a mesma logica do FFmpeg. */
export function resolveFfprobePath(): string {
  const bundled = resolveBinary(ffprobeStatic.path);
  if (bundled) return bundled;
  return 'ffprobe';
}

export interface RunResult {
  stdout: string;
  stderr: string;
}

/**
 * Executa um binario e resolve quando o processo termina com sucesso.
 *
 * @param binary Caminho do executavel.
 * @param args Argumentos da linha de comando.
 * @param onProgress Callback opcional que recebe cada linha de stderr.
 */
function run(
  binary: string,
  args: string[],
  onProgress?: (line: string) => void,
): Promise<RunResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(binary, args, { windowsHide: true });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString();
    });

    child.stderr.on('data', (chunk: Buffer) => {
      const text = chunk.toString();
      stderr += text;
      if (onProgress) {
        for (const line of text.split(/\r?\n|\r/)) {
          if (line.trim().length > 0) onProgress(line.trim());
        }
      }
    });

    child.on('error', (error) => {
      reject(
        new AppError(
          `Nao foi possivel executar "${binary}": ${describeError(error)}`,
          'Verifique se o FFmpeg foi instalado junto com as dependencias do projeto (npm install).',
        ),
      );
    });

    child.on('close', (code) => {
      if (code === 0) {
        resolve({ stdout, stderr });
        return;
      }
      // As ultimas linhas do stderr normalmente contem a causa real do erro.
      const detail = stderr.trim().split(/\r?\n/).slice(-4).join('\n');
      reject(
        new AppError(
          `O FFmpeg falhou (codigo ${code}).`,
          detail || 'Rode novamente com --keep-temp para inspecionar a captura bruta.',
        ),
      );
    });
  });
}

/** Executa o FFmpeg com os argumentos informados. */
export function runFfmpeg(
  args: string[],
  onProgress?: (line: string) => void,
): Promise<RunResult> {
  return run(resolveFfmpegPath(), args, onProgress);
}

/** Verifica se o FFmpeg esta disponivel e funcionando. */
export async function assertFfmpegAvailable(): Promise<void> {
  try {
    await run(resolveFfmpegPath(), ['-version']);
  } catch (error) {
    throw new AppError(
      'O FFmpeg nao esta disponivel neste computador.',
      'Rode "npm install" para baixar o FFmpeg empacotado, ou instale o FFmpeg e adicione-o ao PATH. ' +
        `Detalhe: ${describeError(error)}`,
    );
  }
}

export interface VideoInfo {
  width: number;
  height: number;
  /** Duracao em segundos. */
  duration: number;
}

/** Le largura, altura e duracao de um arquivo de video usando o FFprobe. */
export async function probeVideo(filePath: string): Promise<VideoInfo> {
  const { stdout } = await run(resolveFfprobePath(), [
    '-v',
    'error',
    '-select_streams',
    'v:0',
    '-show_entries',
    'stream=width,height',
    '-show_entries',
    'format=duration',
    '-of',
    'json',
    filePath,
  ]);

  let parsed: {
    streams?: Array<{ width?: number; height?: number }>;
    format?: { duration?: string };
  };

  try {
    parsed = JSON.parse(stdout);
  } catch {
    throw new AppError(
      `Nao foi possivel ler as informacoes do video "${filePath}".`,
      'O arquivo de captura pode estar corrompido. Tente gravar novamente.',
    );
  }

  const stream = parsed.streams?.[0];
  if (!stream?.width || !stream?.height) {
    throw new AppError(
      `O arquivo "${filePath}" nao contem um fluxo de video valido.`,
      'Tente gravar novamente.',
    );
  }

  return {
    width: stream.width,
    height: stream.height,
    duration: Number(parsed.format?.duration ?? 0),
  };
}
