/**
 * Genera los iconos de la app y los iconos de descarga (PNG) desde los SVG fuente.
 * Uso: node tools/generate-icons.js   (requiere sharp instalado en av-tools o localmente)
 */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'assets', 'icons');
let sharp;
try { sharp = require('sharp'); }
catch (e) { sharp = require('C:/Users/Juan Gabriel Soto/AppData/Local/Temp/opencode/av-tools/node_modules/sharp'); }

const src = fs.readFileSync(path.join(dir, 'icon.source.svg'), 'utf8');
const bgTag = '<rect x="0" y="0" width="512" height="512" rx="108" fill="url(#bg)"/>';
if (!src.includes(bgTag)) throw new Error('bg tag not found');
const rest = src.replace(bgTag, '');
const closeIdx = rest.lastIndexOf('</svg>');
const defsEnd = rest.indexOf('</defs>') + '</defs>'.length;
const openIdx = rest.indexOf('>', rest.indexOf('<svg')) + 1;
const head = rest.slice(0, openIdx);
const defs = rest.slice(openIdx, defsEnd);
const body = rest.slice(defsEnd, closeIdx);
const maskable = head + defs +
  '<rect x="0" y="0" width="512" height="512" fill="url(#bg)"/>' +
  '<g transform="translate(256 256) scale(0.8) translate(-256 -256)">' + body + '</g></svg>';
fs.writeFileSync(path.join(dir, 'icon-maskable.source.svg'), maskable);

const downloadSvg = fs.readFileSync(path.join(dir, 'download.source.svg'), 'utf8');

const jobs = [
  [src, 'icon-512.png', 512],
  [src, 'icon-192.png', 192],
  [src, 'apple-touch-icon.png', 180],
  [maskable, 'icon-maskable-512.png', 512],
  [src, 'favicon-32.png', 32],
  [downloadSvg, 'download-24.png', 24],
  [downloadSvg, 'download-48.png', 48],
  [downloadSvg, 'download-96.png', 96],
  [downloadSvg, 'download-badge-192.png', 192]
];

(async () => {
  for (const [svg, file, size] of jobs) {
    await sharp(Buffer.from(svg), { density: 384 }).resize(size, size).png().toFile(path.join(dir, file));
    console.log('icono generado:', file, size + 'x' + size);
  }
})().catch((e) => { console.error(e); process.exit(1); });
