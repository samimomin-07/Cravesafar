// Generates the PWA PNG icons from public/icons/icon.svg.
// Runs automatically before `npm run dev` and `npm run build`,
// so the PNGs never need to be committed to GitHub.
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const sizes = [
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 },
  { file: 'icon-maskable-512.png', size: 512 },
];

await mkdir('public/icons', { recursive: true });
for (const { file, size } of sizes) {
  await sharp('public/icons/icon.svg', { density: 300 })
    .resize(size, size)
    .png()
    .toFile(`public/icons/${file}`);
  console.log(`generated public/icons/${file}`);
}
