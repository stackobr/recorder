import { AppError } from './errors.js';

/**
 * Valida e normaliza a URL informada pelo usuario.
 *
 * Aceita entradas sem protocolo, como `exemplo.com`, assumindo `https://`.
 * Rejeita protocolos que nao sejam http ou https.
 *
 * @returns A URL normalizada, pronta para uso no navegador.
 */
export function validateUrl(input: string): string {
  const trimmed = input.trim();

  if (trimmed.length === 0) {
    throw new AppError(
      'A URL do site esta vazia.',
      'Informe um endereco, por exemplo: --url https://exemplo.com',
    );
  }

  // Sem protocolo o construtor URL falha, entao assumimos https.
  const withProtocol = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    throw new AppError(
      `A URL "${input}" nao parece valida.`,
      'Use um endereco completo, por exemplo: https://exemplo.com',
    );
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new AppError(
      `O protocolo "${parsed.protocol.replace(':', '')}" nao e suportado.`,
      'Apenas enderecos http e https podem ser gravados.',
    );
  }

  if (!parsed.hostname.includes('.') && parsed.hostname !== 'localhost') {
    throw new AppError(
      `A URL "${input}" nao parece ter um dominio valido.`,
      'Verifique se o endereco esta completo, por exemplo: https://exemplo.com',
    );
  }

  return parsed.toString();
}

/**
 * Gera um nome de arquivo legivel a partir do dominio da URL.
 *
 * Exemplo: `https://www.meusite.com/sobre` + `desktop` -> `meusite-com-desktop.mp4`
 */
export function suggestFileName(url: string, mode: string): string {
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    host = 'site';
  }

  const slug = host
    .replace(/^www\./, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();

  return `${slug || 'site'}-${mode}.mp4`;
}
