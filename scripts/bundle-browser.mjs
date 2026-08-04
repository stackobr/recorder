/**
 * Copia o navegador de gravacao para dentro do pacote do app.
 *
 * O Playwright instala o Chromium em uma pasta do usuario, fora do projeto.
 * Para que o app instalado funcione em qualquer computador, o navegador
 * precisa ir junto no instalador.
 *
 * Copiamos apenas o `chromium_headless_shell`, que e a versao usada para
 * gravar: tem cerca de 271 MB contra 427 MB do Chromium completo, que traz
 * interface grafica que nunca usamos.
 */
import { cp, mkdir, rm, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = path.join(root, 'build-browsers');

/** Pasta onde o Playwright guarda os navegadores nesta maquina. */
const source =
  process.env['PLAYWRIGHT_BROWSERS_PATH'] ??
  path.join(process.env['LOCALAPPDATA'] ?? '', 'ms-playwright');

if (!existsSync(source)) {
  console.error(`Nao encontrei os navegadores do Playwright em: ${source}`);
  console.error('Rode "npx playwright install chromium" antes de empacotar.');
  process.exit(1);
}

const entries = await readdir(source, { withFileTypes: true });

/*
 * Pega a versao mais recente do headless shell.
 *
 * Podem existir varias versoes instaladas de builds anteriores; a maior e a
 * que corresponde ao Playwright em uso.
 */
const shells = entries
  .filter((entry) => entry.isDirectory() && entry.name.startsWith('chromium_headless_shell-'))
  .map((entry) => entry.name)
  .sort();

const shell = shells[shells.length - 1];

if (!shell) {
  console.error('Nao encontrei o chromium_headless_shell.');
  console.error('Rode "npx playwright install chromium" antes de empacotar.');
  process.exit(1);
}

await rm(target, { recursive: true, force: true });
await mkdir(target, { recursive: true });

console.log(`Copiando ${shell}...`);
await cp(path.join(source, shell), path.join(target, shell), { recursive: true });

// O winldd e usado pelo Playwright no Windows para checar dependencias.
const winldd = entries
  .filter((entry) => entry.isDirectory() && entry.name.startsWith('winldd-'))
  .map((entry) => entry.name)
  .sort()
  .pop();

if (winldd) {
  await cp(path.join(source, winldd), path.join(target, winldd), { recursive: true });
}

console.log(`Navegador preparado em build-browsers/`);
