/**
 * Gera os icones do app a partir de assets/logo.png.
 *
 * Aplica cantos arredondados no estilo do iOS e produz:
 * - assets/icon.png    icone quadrado com cantos arredondados
 * - assets/icon.ico    icone do instalador e da janela no Windows
 * - src/desktop/ui/logo.png  versao pequena usada na interface
 *
 * O raio segue a proporcao usada pela Apple, cerca de 22,5% do lado, que e o
 * que da a silhueta reconhecivel de app de iPhone.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import pngToIco from 'png-to-ico';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'assets', 'logo.png');

if (!existsSync(source)) {
  console.error('Nao encontrei assets/logo.png.');
  console.error('Salve a imagem da logo nesse caminho e rode de novo.');
  process.exit(1);
}

/** Proporcao do raio em relacao ao lado, no estilo iOS. */
const CORNER_RATIO = 0.225;

/**
 * Recorta a imagem em um quadrado com cantos arredondados.
 *
 * @param size Lado do icone em pixels.
 * @returns O PNG resultante.
 */
async function roundedIcon(size) {
  const radius = Math.round(size * CORNER_RATIO);

  // A mascara define o formato: tudo fora do retangulo arredondado fica
  // transparente.
  const mask = Buffer.from(
    `<svg width="${size}" height="${size}">
       <rect x="0" y="0" width="${size}" height="${size}"
             rx="${radius}" ry="${radius}" fill="#fff"/>
     </svg>`,
  );

  return sharp(source)
    .resize(size, size, { fit: 'cover' })
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

const assetsDir = path.join(root, 'assets');
const uiDir = path.join(root, 'src', 'desktop', 'ui');
await mkdir(assetsDir, { recursive: true });

// Icone principal, usado pelo instalador e pela janela.
await writeFile(path.join(assetsDir, 'icon.png'), await roundedIcon(512));

// Versao pequena para o cabecalho da interface.
await writeFile(path.join(uiDir, 'logo.png'), await roundedIcon(128));

/*
 * O .ico do Windows guarda varios tamanhos no mesmo arquivo: o sistema
 * escolhe o mais adequado para a barra de tarefas, o atalho ou o instalador.
 */
const icoSizes = [16, 24, 32, 48, 64, 128, 256];
const icoBuffers = await Promise.all(icoSizes.map((size) => roundedIcon(size)));
await writeFile(path.join(assetsDir, 'icon.ico'), await pngToIco(icoBuffers));

console.log('Icones gerados:');
console.log('  assets/icon.png            (512px, cantos arredondados)');
console.log('  assets/icon.ico            (instalador e janela do Windows)');
console.log('  src/desktop/ui/logo.png    (cabecalho da interface)');
