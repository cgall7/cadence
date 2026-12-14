# First Light

The Journey painting follows a single road through the Church year. Its nine stops use [the liturgical itinerary](../lib/journey.ts). The map, list and arrivals share one painting. Today, Training and celebration stories retain their own illustrations.

## Artwork

The built-in OpenAI ImageGen tool produced a 1024 × 1536 composition and 13 overlapping detail paintings in December 2026. The four portrait sections measured 1024 × 1536 each. The nine square ones measured 1254 × 1254 each, including five with temporary white margins for transport. Trimming those margins left more than 1020 pixels per side. All 13 were reduced to their final scale, matched to the broad color of the composition and joined along paths of low color difference. The 3000 × 4500 result contains no lettering or controls.

The [full resolution WebP](../public/images/pilgrim-year.webp) is the reference for the app. For a future export, start with the lossless 3000 × 4500 PNG. The two smaller versions serve 2× and 3× phone screens. On the 600 × 900 layout grid each unit is five master pixels. Keep the stop centers, camera path and crop positions in that space.

```sh
node scripts/journey-dawn.mjs /path/to/First-Light-Master.png
node --experimental-strip-types scripts/journey-cards.mjs
```

[Journey exports](../scripts/journey-dawn.mjs) include the 800 × 1200 and 1440 × 2160 overviews and 3:2 windows around the landmarks. The 1440 × 960 arrival images leave space to pan. The cathedral uses a wider 1950 × 1300 window to include its reflection. The [card script](../scripts/journey-cards.mjs) derives the list cards and inline fallback images. The production service worker and the iPhone archive include the local images automatically.

## Generation prompts

### Composition

```text
Paint a large 3000 × 4500 portrait 2:3 fine art oil landscape, full bleed. One breathtaking continuous panoramic view looking down over a luminous alpine valley at first light, like the frontispiece of a masterfully illustrated Catholic prayer book. A single slender warm golden walking road clearly visible winds in sweeping S curves from the top through every landmark down to the bottom. Top to bottom chronology essential. Use a high elevated perspective, layered atmospheric blue distant mountains and pale peach dawn sky in the top tenth, sunlight streaming diagonally from upper left. TOP LEFT at 15% height a small elegant snow-covered steepled chapel, a single glowing arched window in lavender snow. Road across to upper RIGHT a little wooden Christmas stable lit by lanterns in violet snow at 21%. Bends back LEFT over a stone arch bridge crossing a thawing blue brook at 30%. Turns RIGHT into a quiet ochre rocky desert wilderness at 38%. At center 45% an isolated ridge with exactly three slender wooden crosses silhouetted against luminous open cream mist, central cross higher. LEFT 55% the radiant Easter focal point, rocky empty tomb with large round stone rolled aside, a flowering pink fruit tree luminous in sun. RIGHT 63% green open fields and rustic watermill with wheel. LEFT 74% a pale abbey with belltower amid lavender. LOWER RIGHT 85% beautiful Gothic autumn cathedral surrounded by copper trees at water's edge reflected in the calm blue lake stretching across the bottom. Dark painterly foliage framing bottom corners. Let landforms blend naturally. Exquisite delicate architecture, restrained broken brushwork, soft edges, deep cool blue shadows, warm grazing highlights. Large restful spaces of snow, meadow and lake. Like a Corot landscape with the light of Turner. Sacred, calm, never garish. No people, no text, no UI, no labels, no borders, no graphic dots, no pixels or outlines, no neon, no seams, no panels.
```

### Portrait detail

```text
Repaint this exact cropped portion of a larger oil painting at native 1024x1536 resolution, portrait 2:3, with finer genuine detail. Exact full bleed registration is crucial. Preserve the EXACT composition, scale, all edges and partial objects cut off by frame, exact colors, light, contours and positions down to the smallest details. Do not zoom or reframe. Delicate luminous plein air oil brushwork, natural supple edges, refined atmospheric distance, subtle finely observed detail in existing forms. Avoid digital sharpening, grain, stippling, repetitive textures, or exaggerated contrast. Do not add objects, people, letters or signatures. No margins.
```

### Square detail

```text
Repaint this exact cropped portion of a larger oil painting at native 1024x1024 resolution, square 1:1, with finer genuine detail. Exact full bleed registration is crucial. Preserve the EXACT composition, scale, all edges and partial objects cut off by frame, exact colors, light, contours and positions down to the smallest details. Do not zoom or reframe. Delicate luminous plein air oil brushwork, natural supple edges, refined atmospheric distance, subtle finely observed detail in existing forms. Avoid digital sharpening, grain, stippling, repetitive textures, or exaggerated contrast. Do not add objects, people, letters or signatures. No margins.
```

### Square detail with a removable margin

```text
This square depicts a painting mounted on pure white. KEEP THE EXACT FLAT WHITE BORDER, 8.2 percent pure blank white margin around all four sides. Inside the white mat, repaint the central square image of this cropped portion of a larger oil painting, with finer genuine detail. Exact registration is crucial. Preserve the EXACT composition, scale, all edges and partial objects cut off by frame, exact colors, light, contours and positions down to the smallest details. Do not zoom or reframe. Delicate luminous plein air oil brushwork, natural supple edges, refined atmospheric distance, subtle finely observed detail in existing forms. Avoid digital sharpening, grain, stippling, repetitive textures, or exaggerated contrast. Do not add objects, people, letters or signatures. Preserve all four straight, plain pure white borders as in the supplied source. Square 1:1.
```
