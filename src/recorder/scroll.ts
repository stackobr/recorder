import type { Page } from 'playwright';
import { SPEED_PIXELS_PER_SECOND, type ScrollSpeed } from '../types.js';

export interface ScrollOptions {
  /** Duracao total do scroll em segundos. Quando ausente, usa a velocidade. */
  duration?: number;
  /** Preset de velocidade, usado quando nao ha duracao fixa. */
  speed: ScrollSpeed;
}

/** Limites de seguranca para a duracao calculada automaticamente. */
const MIN_AUTO_DURATION_SECONDS = 4;
const MAX_AUTO_DURATION_SECONDS = 120;

/**
 * Mede a altura total rolavel da pagina, em pixels.
 *
 * Considera o maior valor entre `body` e `documentElement` porque sites usam
 * estruturas diferentes, e desconta a altura da janela: o que interessa e
 * quanto ainda da para rolar.
 */
export async function getScrollableHeight(page: Page): Promise<number> {
  // Avaliado como string pelo mesmo motivo descrito em smoothScrollToBottom.
  return page.evaluate(`
    (function () {
      var doc = document.documentElement;
      var body = document.body;
      var totalHeight = Math.max(
        doc.scrollHeight,
        doc.offsetHeight,
        body ? body.scrollHeight : 0,
        body ? body.offsetHeight : 0
      );
      return Math.max(0, totalHeight - window.innerHeight);
    })()
  `) as Promise<number>;
}

/**
 * Calcula quanto tempo o scroll deve durar.
 *
 * Se o usuario informou `--duration`, esse valor manda. Caso contrario a
 * duracao vem da altura da pagina dividida pela velocidade escolhida, sempre
 * dentro de limites razoaveis.
 */
export function resolveScrollDuration(
  scrollableHeight: number,
  options: ScrollOptions,
): number {
  if (options.duration !== undefined) {
    return options.duration;
  }

  if (scrollableHeight <= 0) {
    return MIN_AUTO_DURATION_SECONDS;
  }

  const pixelsPerSecond = SPEED_PIXELS_PER_SECOND[options.speed];
  const raw = scrollableHeight / pixelsPerSecond;

  return Math.min(MAX_AUTO_DURATION_SECONDS, Math.max(MIN_AUTO_DURATION_SECONDS, raw));
}

