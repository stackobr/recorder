/**
 * Abre o app desktop.
 *
 * Alguns ambientes definem ELECTRON_RUN_AS_NODE=1, o que faz o Electron rodar
 * como Node comum: a API grafica some e o app quebra com
 * "Cannot read properties of undefined (reading 'whenReady')".
 *
 * Este script remove essa variavel antes de abrir o app, garantindo que ele
 * sempre suba como aplicacao grafica.
 */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Caminho do executavel do Electron instalado no projeto. */
const electronPath = require('electron');

const env = { ...process.env };
delete env['ELECTRON_RUN_AS_NODE'];

const child = spawn(electronPath, ['.'], {
  cwd: root,
  env,
  stdio: 'inherit',
});

child.on('close', (code) => {
  process.exit(code ?? 0);
});
