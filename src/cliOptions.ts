import path from 'node:path';
import type { RecordOptions } from './types.js';
import {
  DEFAULTS,
  VALID_FPS,
  parseBackground,
  parseFps,
  parseMode,
  parseSpeed,
} from './options.js';
import { AppError } from './utils/errors.js';
import { OUTPUT_DIR, resolveOutputPath } from './utils/paths.js';
import { suggestFileName, validateUrl } from './utils/validateUrl.js';

export const HELP_TEXT = `
Site Story Recorder - transforme um site em video vertical 1080x1920

USO
  npm run record -- --url <endereco> [opcoes]

OPCOES
  --url <endereco>       URL do site a gravar. Obrigatorio.
  --mode <modo>          Modo de captura: desktop ou mobile. Padrao: desktop.
  --output <arquivo>     Caminho do MP4 final. Padrao: ./output/<dominio>-<modo>.mp4
  --duration <segundos>  Duracao do scroll. Quando ausente, e calculada pela pagina.
  --speed <velocidade>   Velocidade do scroll: slow, medium ou fast. Padrao: medium.
  --fps <numero>         Quadros por segundo: 24, 30 ou 60. Padrao: 30.
  --intro-pause <seg>    Pausa antes do scroll. Padrao: 2.
  --outro-pause <seg>    Pausa depois do scroll. Padrao: 2.
  --background <cor>     Cor das margens do video. Padrao: #0B0B0F.
  --headed               Mostra a janela do navegador durante a gravacao.
  --keep-temp            Mantem os arquivos temporarios da captura.
  --help, -h             Mostra esta ajuda.

EXEMPLOS
  npm run record -- --url https://exemplo.com --mode desktop
  npm run record -- --url https://exemplo.com --mode mobile --fps 60
  npm run record -- --url https://exemplo.com --duration 30 --output ./output/demo.mp4

A saida final e sempre MP4 em 1080x1920, seja no modo desktop ou mobile.
`.trim();

/** Resultado da leitura dos argumentos. */
export type ParsedArgs =
  | { kind: 'help' }
  | { kind: 'record'; options: RecordOptions };

/** Mapa cru de argumentos: `--chave valor` e flags booleanas. */
type RawArgs = Map<string, string | boolean>;

/** Le os argumentos em pares chave/valor, sem interpretar os tipos ainda. */
function tokenize(argv: string[]): RawArgs {
  const args: RawArgs = new Map();

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === undefined) continue;

    if (!token.startsWith('-')) {
      throw new AppError(
        `Argumento inesperado: "${token}".`,
        'Use --help para ver as opcoes disponiveis.',
      );
    }

    const key = token.replace(/^--?/, '');
    const next = argv[i + 1];

    // Se o proximo token nao for outra opcao, ele e o valor desta.
    if (next !== undefined && !next.startsWith('-')) {
      args.set(key, next);
      i += 1;
    } else {
      args.set(key, true);
    }
  }

  return args;
}

/** Le uma opcao de texto, garantindo que ela tenha um valor. */
function readString(args: RawArgs, key: string): string | undefined {
  const value = args.get(key);
  if (value === undefined) return undefined;
  if (typeof value !== 'string') {
    throw new AppError(
      `A opcao --${key} precisa de um valor.`,
      'Use --help para ver os exemplos de uso.',
    );
  }
  return value;
}

/** Le uma opcao numerica, validando que ela seja um numero positivo. */
function readNumber(args: RawArgs, key: string): number | undefined {
  const raw = readString(args, key);
  if (raw === undefined) return undefined;

  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    throw new AppError(
      `O valor de --${key} precisa ser um numero maior que zero (recebido: "${raw}").`,
      `Exemplo: --${key} 30`,
    );
  }
  return value;
}

/**
 * Le e valida todos os argumentos da linha de comando.
 *
 * Aplica os valores padrao e resolve o caminho de saida, criando a pasta de
 * destino se necessario.
 */
export async function parseArgsAsync(argv: string[]): Promise<ParsedArgs> {
  const args = tokenize(argv);

  if (args.has('help') || args.has('h') || argv.length === 0) {
    return { kind: 'help' };
  }

  const rawUrl = readString(args, 'url');
  if (rawUrl === undefined) {
    throw new AppError(
      'Informe a URL do site que voce quer gravar.',
      'Exemplo: npm run record -- --url https://exemplo.com --mode desktop',
    );
  }

  const url = validateUrl(rawUrl);
  const mode = parseMode(readString(args, 'mode'));
  const speed = parseSpeed(readString(args, 'speed'));
  const fps = parseFps(readNumber(args, 'fps'));
  const background = parseBackground(readString(args, 'background'));
  const duration = readNumber(args, 'duration');

  const introPause = readNumber(args, 'intro-pause') ?? DEFAULTS.introPause;
  const outroPause = readNumber(args, 'outro-pause') ?? DEFAULTS.outroPause;

  // Sem --output, o nome vem do dominio do site e do modo de captura.
  const requestedOutput =
    readString(args, 'output') ?? path.join(OUTPUT_DIR, suggestFileName(url, mode));
  const output = await resolveOutputPath(requestedOutput);

  return {
    kind: 'record',
    options: {
      url,
      mode,
      output,
      ...(duration !== undefined ? { duration } : {}),
      speed,
      fps,
      introPause,
      outroPause,
      background,
      headed: args.get('headed') === true,
      keepTemp: args.get('keep-temp') === true,
    },
  };
}
