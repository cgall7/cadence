// The iOS catalog holds the opaque master. Browser tabs use a bolder, simplified drawing.
import { copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const file = name => fileURLToPath(new URL('../' + name, import.meta.url));
const master = sharp(file('ios/Assets.xcassets/AppIcon.appiconset/Cadence.png'));
const { width, height, hasAlpha } = await master.metadata();
if (width !== 1024 || height !== 1024 || hasAlpha) throw new Error('Expected a 1024px opaque iOS icon.');
for (const size of [180, 192, 512]) {
  await master.clone().resize(size).png({ compressionLevel: 9 }).toFile(file(`public/icon-${size}.png`));
}
for (const name of ['icon.svg', 'cadence-mark.svg']) {
  await copyFile(file('public/favicon.svg'), file('public/' + name));
}
