import path from 'node:path';
import { existsSync } from 'node:fs';

/**
 * Localiza os binarios que o app usa: o navegador e o FFmpeg.
 *
 * Em desenvolvimento eles vivem em `node_modules` e na pasta do Playwright.
 * No app instalado sao copiados para dentro de `resources`, e os caminhos
 * originais deixam de existir. Este modulo resolve os dois casos.
 */

/** Pasta `resources` do app instalado, ou undefined em desenvolvimento. */
function resourcesDir(): string | undefined {
  const resources = (process as NodeJS.Process & { resourcesPath?: string })
    .resourcesPath;
  return typeof resources === 'string' ? resources : undefined;
}

/**
 * Caminho do navegador embutido no app instalado.
 *
 * @returns O caminho, ou undefined para usar o local padrao do Playwright.
 */
export function bundledBrowsersPath(): string | undefined {
  const resources = resourcesDir();
  if (!resources) return undefined;

  const bundled = path.join(resources, 'browsers');
  return existsSync(bundled) ? bundled : undefined;
}

/**
 * Ajusta o caminho de um binario de `node_modules` para o app instalado.
 *
 * Os pacotes com binarios ficam em `resources/app.asar.unpacked`, porque um
 * executavel nao pode rodar de dentro do arquivo compactado do Electron.
 */
export function resolveBinary(originalPath: string | null): string | undefined {
  if (!originalPath) return undefined;

  /*
   * O caminho desempacotado tem prioridade.
   *
   * Dentro de um app empacotado, o Node enxerga o conteudo do `app.asar` como
   * se fosse uma pasta comum, entao `existsSync` no caminho original responde
   * que o arquivo existe. O Windows, porem, nao consegue executar um binario
   * de dentro do asar: a chamada falha com ENOENT. Por isso verificamos
   * primeiro a copia extraida em `app.asar.unpacked`.
   */
  if (originalPath.includes('app.asar')) {
    const unpacked = originalPath.replace('app.asar', 'app.asar.unpacked');
    if (existsSync(unpacked)) return unpacked;
  }

  // Em desenvolvimento, o caminho original e o correto.
  if (existsSync(originalPath)) return originalPath;

  return undefined;
}
