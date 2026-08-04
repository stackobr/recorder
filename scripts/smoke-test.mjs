/**
 * Teste de fumaca do app empacotado.
 *
 * Roda o motor de gravacao usando o codigo que foi para dentro do pacote, com
 * os mesmos caminhos que o usuario final tera. Serve para confirmar que o
 * navegador e o FFmpeg embutidos funcionam antes de distribuir o instalador.
 *
 * Uso: node scripts/smoke-test.mjs [url]
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const unpacked = path.join(root, 'release', 'win-unpacked');
const url = process.argv[2] ?? 'https://example.com';

/*
 * Executa o binario do app em modo Node, apontando para o motor compilado.
 * Assim exercitamos exatamente os arquivos empacotados, incluindo a
 * resolucao de caminhos do navegador e do FFmpeg.
 */
const script = `
  process.env.PLAYWRIGHT_BROWSERS_PATH = ${JSON.stringify(path.join(unpacked, 'resources', 'browsers'))};
  const { record } = require(${JSON.stringify(path.join(unpacked, 'resources', 'app.asar', 'dist', 'record.js'))});
  const { buildRecordOptions } = require(${JSON.stringify(path.join(unpacked, 'resources', 'app.asar', 'dist', 'options.js'))});

  buildRecordOptions({ url: ${JSON.stringify(url)}, mode: 'desktop', outputFolder: '' })
    .then((options) => record({ ...options, duration: 4 }, (p) => {
      if (p.stage === 'done') console.log('OK ' + p.detail);
    }))
    .then((r) => {
      console.log('ARQUIVO: ' + r.output);
      process.exit(0);
    })
    .catch((e) => {
      console.error('FALHOU: ' + (e && e.message ? e.message : e));
      if (e && e.hint) console.error('DICA: ' + e.hint);
      process.exit(1);
    });
`;

const child = spawn(path.join(unpacked, 'Recorder.exe'), ['-e', script], {
  env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
  stdio: 'inherit',
});

child.on('close', (code) => process.exit(code ?? 0));
