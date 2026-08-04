/**
 * Copia os arquivos da interface para dist/.
 *
 * O TypeScript compila apenas .ts, entao o HTML, o CSS, o JavaScript da
 * interface e o preload precisam ser copiados manualmente depois do build.
 */
import { cp, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'src', 'desktop');
const target = path.join(root, 'dist', 'desktop');

/*
 * Os icones sao gerados a partir de assets/logo.png e nao ficam no
 * repositorio. Se ainda nao existirem, geramos agora: assim quem clona o
 * projeto consegue compilar sem precisar rodar um comando extra.
 */
if (!existsSync(path.join(source, 'ui', 'logo.png'))) {
  console.log('Gerando os icones a partir de assets/logo.png...');
  execFileSync(process.execPath, [path.join(root, 'scripts', 'build-icons.mjs')], {
    stdio: 'inherit',
  });
}

await mkdir(target, { recursive: true });

// Interface: HTML, CSS e o script do renderer.
await cp(path.join(source, 'ui'), path.join(target, 'ui'), { recursive: true });

// Preload: e CommonJS e nao passa pelo compilador.
await cp(path.join(source, 'preload.cjs'), path.join(target, 'preload.cjs'));

console.log('Arquivos da interface copiados para dist/desktop.');
