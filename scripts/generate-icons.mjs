// Renders the PWA/apple-touch PNGs from the SVG sources in public/.
// Run with `pnpm icons` after editing public/pwa-icon.svg or pwa-maskable.svg.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const publicDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../public',
);

const outputs = [
  { source: 'pwa-icon.svg', file: 'pwa-192.png', size: 192 },
  { source: 'pwa-icon.svg', file: 'pwa-512.png', size: 512 },
  { source: 'pwa-maskable.svg', file: 'pwa-maskable-512.png', size: 512 },
  // iOS rounds the corners itself and rejects transparency, so use the
  // full-bleed source on an opaque background.
  {
    source: 'pwa-maskable.svg',
    file: 'apple-touch-icon.png',
    size: 180,
    opaque: true,
  },
];

for (const { source, file, size, opaque } of outputs) {
  const svg = await readFile(path.join(publicDir, source));
  let image = sharp(svg, { density: 384 }).resize(size, size);
  if (opaque) image = image.flatten({ background: '#2f6f5e' });
  await image.png().toFile(path.join(publicDir, file));
  console.log(`wrote public/${file}`);
}
