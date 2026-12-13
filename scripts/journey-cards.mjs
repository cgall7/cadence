// Optional asset preparation. Use Node with --experimental-strip-types.
// The runtime and offline builds use the checked-in WebP files directly.
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { chapterScene, journeyChapters } from '../lib/journey.ts';

for (const chapter of journeyChapters(2027)) {
  const full = fileURLToPath(new URL('../public' + chapterScene(chapter.part), import.meta.url));
  const card = fileURLToPath(new URL('../public/images/journey-' + chapter.art + '.webp', import.meta.url));
  const inline = fileURLToPath(new URL('../app/journey-previews/' + chapter.art + '.webp', import.meta.url));
  // The large card is also the fallback for a failed scene request.
  await sharp(full).resize(576).webp({ quality: 90, effort: 6 }).toFile(card);
  await sharp(full).resize(162).webp({ quality: 84, effort: 6 }).toFile(inline);
}
