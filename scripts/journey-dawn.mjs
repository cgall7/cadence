// Usage: node scripts/journey-dawn.mjs path/to/master.png
// Then regenerate list cards and inline previews with journey-cards.mjs.
import assert from 'node:assert/strict';
import sharp from 'sharp';

const source = sharp(process.argv[2]);
const { width, height } = await source.metadata();
assert(width >= 3000 && width * 3 === height * 2);
const exportWebp = (image, name) => image.webp({ quality: 93, smartSubsample: true, effort: 6 })
  .toFile('public/images/pilgrim-' + name + '.webp');

await exportWebp(source.clone().resize(3000), 'year');
for (const size of [800, 1440]) {
  await exportWebp(source.clone().resize(size), 'year-' + size);
}

// Frame each landmark on the same 600 × 900 plane as the map's route.
// Keep enough of the approach visible for the horizontal pan.
const views = {
  advent: [0, 0], christmas: [312, 35], winter: [0, 126],
  lent: [312, 199], triduum: [163, 266], easter: [0, 333],
  summer: [312, 388], michael: [0, 498], autumn: [285, 566, 312],
};
const pixels = n => Math.round(n * width / 600);
for (const [part, [x, y, span = 288]] of Object.entries(views)) {
  await exportWebp(source.clone().extract({
    left: pixels(x), top: pixels(y), width: pixels(span), height: pixels(span * 2 / 3),
  }), part);
}
