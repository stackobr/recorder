import path from 'node:path';
import type { CaptureMode, RecordOptions, ScrollSpeed } from './types.js';
import { AppError } from './utils/errors.js';
import { OUTPUT_DIR, resolveOutputPath } from './utils/paths.js';
import { suggestFileName, validateUrl } from './utils/validateUrl.js';

/** Valores padrao aplicados quando o usuario nao informa a opcao. */
export const DEFAULTS = {
  mode: 'desktop' as CaptureMode,
  /*
   * Scroll lento por padrao: e o ritmo que permite ler o conteudo do site
   * durante a apresentacao, em vez de so ver as secoes passarem.
   */
  speed: 'slow' as ScrollSpeed,
  /*
   * 60 fps por padrao. O dobro de quadros deixa o movimento com aparencia
   * de camera profissional, sem o leve tranco perceptivel a 30 fps.
   */
  fps: 60,
  /*
   * Pausa antes do scroll. Alem de dar respiro no inicio do video, ela deixa
   * animacoes de entrada terminarem antes da gravacao comecar a rolar.
   */
  introPause: 3,
  outroPause: 2,
  /** Cinza bem escuro e neutro: discreto e nao compete com o site. */
  background: '#0B0B0F',
};

export const VALID_MODES: readonly string[] = ['desktop', 'mobile'];
export const VALID_SPEEDS: readonly string[] = ['slow', 'medium', 'fast'];
export const VALID_FPS: readonly number[] = [24, 30, 60];

/**
 * Valores vindos do formulario da interface grafica.
 *
 * A interface pede apenas o essencial. Velocidade, FPS e duracao nao sao
 * perguntados: o motor usa sempre a melhor configuracao possivel.
 */
export interface FormValues {
  url: string;
  mode: string;
  /** Pasta onde salvar. O nome do arquivo e gerado a partir do dominio. */
  outputFolder: string;
}

/** Valida o modo de captura. */
export function parseMode(raw: string | undefined): CaptureMode {
  if (raw === undefined) return DEFAULTS.mode;

  const mode = raw.toLowerCase();
  if (!VALID_MODES.includes(mode)) {
    throw new AppError(
      `Modo de captura invalido: "${raw}".`,
      'Escolha entre desktop e mobile.',
    );
  }
  return mode as CaptureMode;
}

/** Valida o preset de velocidade do scroll. */
export function parseSpeed(raw: string | undefined): ScrollSpeed {
  if (raw === undefined) return DEFAULTS.speed;

  const speed = raw.toLowerCase();
  if (!VALID_SPEEDS.includes(speed)) {
    throw new AppError(
      `Velocidade invalida: "${raw}".`,
      'Escolha entre slow, medium e fast.',
    );
  }
  return speed as ScrollSpeed;
}

/** Valida o FPS do video final. */
export function parseFps(raw: number | undefined): number {
  if (raw === undefined) return DEFAULTS.fps;

  if (!VALID_FPS.includes(raw)) {
    throw new AppError(
      `FPS invalido: ${raw}.`,
      `Use um destes valores: ${VALID_FPS.join(', ')}.`,
    );
  }
  return raw;
}

/** Valida a cor de fundo em formato hexadecimal ou nome reconhecido. */
export function parseBackground(raw: string | undefined): string {
  if (raw === undefined) return DEFAULTS.background;

  const isHex = /^#?[0-9a-fA-F]{6}$/.test(raw);
  const isNamed = /^[a-zA-Z]+$/.test(raw);

  if (!isHex && !isNamed) {
    throw new AppError(
      `Cor de fundo invalida: "${raw}".`,
      'Use um hexadecimal como #0B0B0F ou um nome como black.',
    );
  }

  // O FFmpeg aceita nomes de cor e hexadecimais iniciados por #.
  return isHex && !raw.startsWith('#') ? `#${raw}` : raw;
}

/**
 * Monta as opcoes de gravacao a partir do formulario da interface grafica.
 *
 * O nome do arquivo e derivado do dominio do site, e um sufixo numerico e
 * adicionado quando ja existe um video com o mesmo nome, para nunca
 * sobrescrever um trabalho anterior sem aviso.
 */
export async function buildRecordOptions(values: FormValues): Promise<RecordOptions> {
  const url = validateUrl(values.url);
  const mode = parseMode(values.mode);

  const folder = values.outputFolder?.trim() || OUTPUT_DIR;
  const fileName = suggestFileName(url, mode);
  const output = await resolveOutputPath(path.join(folder, fileName));

  return {
    url,
    mode,
    output,
    // Duracao sempre automatica: calculada pela altura real da pagina.
    speed: DEFAULTS.speed,
    fps: DEFAULTS.fps,
    introPause: DEFAULTS.introPause,
    outroPause: DEFAULTS.outroPause,
    background: DEFAULTS.background,
    headed: false,
    keepTemp: false,
  };
}
