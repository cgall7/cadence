# Cadence illustrations

For the Journey overview, arrivals and season cards, see [First Light](JOURNEY_PAINTING.md).

These 23 original illustrations were generated for Cadence in December 2026 using the built-in OpenAI ImageGen tool in text-to-image mode. The prompts below are the generation inputs. The daybook adds all text, controls and animated accents separately.

## App assets

The panoramas leave space for a title and a navigation control. The square compositions keep the subject visible on the right of a Training card and open at full width in a guide or a feast story. The guides, feast stories and Journey arrivals include descriptions for readers who use assistive technology. The daybook serves the WebP files locally and includes them in the offline cache and iPhone bundle.

| Collection | Pixels | WebP quality |
| --- | --- | --- |
| Church year | 1660 × 830 | 91 |
| Prayer and celebrations | 1170 × 1170 | 91 |
| Movement | 960 × 960 | 88 |

The digital masters were resized proportionally with Sharp using smart chroma subsampling and effort 6. To update the nine Journey cards after changing an arrival painting, run the following command from the repository root with Node 22.13 or later and Sharp installed.

```sh
node --experimental-strip-types scripts/journey-cards.mjs
```

The script reads the chapter paintings selected by `lib/journey.ts`. It creates 576-pixel-wide cards in `public/images/journey-*.webp` and 162-pixel-wide fallback images in `app/journey-previews/`. The earlier versions live in `artwork/previous/` outside the app bundle. [Image credits](../public/images/SOURCES.txt) also cover artwork from earlier editions.

## Generation prompts

### The chapel in the snow

[`public/images/advent-road.webp`](../public/images/advent-road.webp)

A lantern-lit road to the Advent chapel.

```text
Use case: illustration-story. Original wide landscape, aspect ratio 2:1, single full-bleed pixel art background for the chapter opening of an exquisitely illustrated Catholic daybook. Evocative, jewel-like, atmospheric and magical. Classic 32-bit adventure pixel art with a restrained number of rich color ramps, deliberate visible small square pixel clusters, crisp stepped curves, very strong readable shapes and selective glints of light. Cinematic scale and depth. Keep left third atmospheric, darker and quieter, a space for a title overlay to be added in the app. Concentrate the focal landmark between 50% and 74% of the picture width, vertically centered with plenty of sky, so that it fits well inside a square crop and is clearly visible at small phone size. Don't put any important subject at top right. Avoid blur, grainy textures, painterly smudges or photorealism. No people or characters. No text, no words, no logos or signatures, no UI or borders. Advent. A winding, sparkling snow-covered uphill pilgrimage road, lined with a handful of tiny warm pool-of-light lanterns, curves gently from the lower right to a beautiful small alpine Catholic chapel at the crest of a snowy hill. The cream chapel has a slender wooden bell tower, a simple golden Latin cross with sky around it and a glowing arched open oak doorway the color of honey, inviting us in. Heavy snow rests on fir branches. First light of rose dawn meets a rich royal purple, starlit violet twilight sky over layered snow-capped mountains and a distant valley. Rich periwinkle blue snow with tiny gold reflections. A few flakes floating. A quiet feeling of deep anticipation and hope. No holiday decorations, let the light on the path lead us to the chapel.
```

### The road to Bethlehem

[`public/images/bethlehem-road.webp`](../public/images/bethlehem-road.webp)

The Magi follow the star toward Bethlehem.

```text
Use case: illustration-story. Original wide landscape, aspect ratio 2:1, single full-bleed pixel art background for the chapter opening of an exquisitely illustrated Catholic daybook. Evocative, jewel-like, atmospheric and magical. Classic 32-bit adventure pixel art with a restrained number of rich color ramps, deliberate visible small square pixel clusters, crisp stepped curves, very strong readable shapes and selective glints of light. Cinematic scale and depth. Keep left third atmospheric, darker and quieter, a space for a title overlay to be added in the app. Concentrate the focal landmark between 50% and 74% of the picture width, vertically centered with plenty of sky, so that it fits well inside a square crop and is clearly visible at small phone size. Don't put any important subject at top right. Avoid blur, grainy textures, painterly smudges or photorealism. The only people in this painting are the three Magi. No text, no words, no logos or signatures, no UI or borders. Twilight road to Bethlehem. In a glorious cobalt and violet sky, the one large brilliant eight-pointed golden star of Bethlehem hangs directly over a golden little hilltop town in the middle of the frame. Locate the main star at x=52% y=25% of this image with a clear halo of sky around it. A river of little stars, rolling purple hills and distant blue mountains. On the RIGHT side three distinct richly-dressed wise men in red, teal and gold travelling on three camels in profile along a ridge, all moving left toward the star. Exactly three camels, each with one rider, each a bold clean silhouette rim lit with golden edges against the glowing rose horizon and layered mountains. The Magi and camels should all be on the right side in the middle height of the frame. Strong sense of wondrous motion, regal capes lifting in the breeze. Deep indigo at far left. No other animals, no other people.
```

### Calvary

[`public/images/calvary.webp`](../public/images/calvary.webp)

Three crosses seen from the cloister at dusk.

```text
Use case: illustration-story. Original wide landscape, aspect ratio 2:1, single full-bleed pixel art background for the chapter opening of an exquisitely illustrated Catholic daybook. Evocative, jewel-like, atmospheric and magical. Classic 32-bit adventure pixel art with a restrained number of rich color ramps, deliberate visible small square pixel clusters, crisp stepped curves, very strong readable shapes and selective glints of light. Cinematic scale and depth. Keep left third atmospheric, darker and quieter, a space for a title overlay to be added in the app. Concentrate the focal landmark between 50% and 74% of the picture width, vertically centered with plenty of sky, so that it fits well inside a square crop and is clearly visible at small phone size. Don't put any important subject at top right. Avoid blur, grainy textures, painterly smudges or photorealism. No people or characters. No text, no words, no logos or signatures, no UI or borders. The Easter Triduum, seen through an arch of a profoundly quiet ancient stone cloister at twilight. The dramatic centerpiece is a distant hill framed through the main arch with THREE EMPTY wooden Latin crosses silhouetted against the last brilliant band of rose-gold sunlight at the horizon, a tall central cross flanked by two smaller crosses. The center cross should be around 63 percent of the way from the left edge of the frame. No people or figures anywhere. A stone path through the dusky cloister courtyard follows a gentle incline up to the hill. A few olive trees in dark silhouette and a single glowing square lantern on a stone ledge lower right. Last rays stream through purple cloudbanks between layers of distant Judean hills. Moody deep aubergine and indigo contrasted with glowing apricot and crimson, a few evening stars. Sacred, solemn, hushed, expectant, profoundly still. No depictions of injury.
```

### The lavender path

[`public/images/lavender.webp`](../public/images/lavender.webp)

A hilltop chapel surrounded by late-summer lavender.

```text
Use case: illustration-story. Original wide landscape, aspect ratio 2:1, single full-bleed pixel art background for the chapter opening of an exquisitely illustrated Catholic daybook. Evocative, jewel-like, atmospheric and magical. Classic 32-bit adventure pixel art with a restrained number of rich color ramps, deliberate visible small square pixel clusters, crisp stepped curves, very strong readable shapes and selective glints of light. Cinematic scale and depth. Keep left third atmospheric, darker and quieter, a space for a title overlay to be added in the app. Concentrate the focal landmark between 50% and 74% of the picture width, vertically centered with plenty of sky, so that it fits well inside a square crop and is clearly visible at small phone size. Don't put any important subject at top right. Avoid blur, grainy textures, painterly smudges or photorealism. No people or characters. No text, no words, no logos or signatures, no UI or borders. Late summer at the hilltop chapel of Saint Michael in Umbria. Small Romanesque chapel, warm golden limestone, a single bronze bell suspended in an arch topped by a simple Latin cross with generous clear sky above, weathered wooden door ajar with light spilling out, flanked by a pair of tall dark green cypress trees and a few red poppies. A curving warm stone footpath climbs between lush rows of fragrant purple lavender to the door. Low sun pours across the field from between distant mountain ridges, pink and apricot light edged clouds. A pair of swallows high above the hills. Huge sense of place, quiet refuge, invitation, a hint of the angelic in the sweep of the clouds. No human or angel figures.
```

### The cathedral at dusk

[`public/images/cathedral.webp`](../public/images/cathedral.webp)

The autumn cathedral at the end of the Church year.

```text
Use case: illustration-story. Original wide landscape, aspect ratio 2:1, single full-bleed pixel art background for the chapter opening of an exquisitely illustrated Catholic daybook. Evocative, jewel-like, atmospheric and magical. Classic 32-bit adventure pixel art with a restrained number of rich color ramps, deliberate visible small square pixel clusters, crisp stepped curves, very strong readable shapes and selective glints of light. Cinematic scale and depth. Keep left third atmospheric, darker and quieter, a space for a title overlay to be added in the app. Concentrate the focal landmark between 50% and 74% of the picture width, vertically centered with plenty of sky, so that it fits well inside a square crop and is clearly visible at small phone size. Don't put any important subject at top right. Avoid blur, grainy textures, painterly smudges or photorealism. No people or characters. No text, no words, no logos or signatures, no UI or borders. The final destination on the trail through the Church year, an autumn cathedral on the feast of Christ the King. An unforgettable Gothic cathedral, its warm pale stone, two spires, glowing golden rose window and arched oak doors touched by late afternoon honey light. A walking path carpeted with fiery copper maple leaves curves up to the cathedral through a park of scarlet, yellow, amber and deepest crimson trees. A single glowing brass lantern on the right, leaves floating across the path. The view to the left looks over a pristine sapphire lake at the base of layered blue mountains. A luminous peach, gold and lilac sky. Make the cathedral an unmistakable, exquisitely detailed silhouette fully in frame, with sky above both spires. Joyful arrival, the breathtaking culmination of a long pilgrimage.
```

### The Nativity

[`public/images/nativity.webp`](../public/images/nativity.webp)

Mary and Joseph beside the newborn Jesus.

```text
Use case: illustration-story. Create a single, finished, full-bleed square 1:1 illustration for Cadence, a beautifully crafted Catholic daybook. Exceptional hand-placed pixel art with rich, luminous jewel colors and cinematic lighting, like the very finest 32-bit narrative adventure game. Graphic, clean clusters of visible square pixels with stepped contours and selective tiny sparkling highlights, elegant readable silhouettes, dimensional color ramps. Emotional, joyful and reverent. No blur, no painterly smears, no 3D rendering, no chibi or anime. No lettering, no type, no marks, no logos, no borders, no UI. Composed to read immediately at 390px square. Keep essential imagery out of the bottom 12 percent which will softly fade into navy in the app.
Christmas Eve, Luke 2. An intimate, very close Nativity inside the warm timber shelter in Bethlehem, looking toward the stars. The Holy Family fills the composition. At the center foreground lies ONE beautiful very small newborn baby Jesus, safely swaddled fully in ivory cloth with only his face visible, asleep on golden straw in a humble, clearly visible wooden manger. Warm amber light from the manger illuminates the gentle faces of Mary, a young Middle Eastern mother kneeling at left in a sapphire-blue mantle with a soft cream veil, and Saint Joseph, a warmly bearded Middle Eastern man in an ochre cloak, leaning in from the right. Both gazes meet at the baby. A delicate fine golden halo around each head. A small white lamb by the manger. A patch of vivid cobalt and ultramarine starlit sky visible between the roof beams, with one large scintillating eight-pointed gold star in the top center above a distant hill town, a few lights in windows. Quiet, deeply tender, feeling the wonder of a new baby. Rich blue shadows, rim lighting, amber and vermilion warmth. Faces and child are large, distinct and lovingly drawn. No visitors or extra people.
```

### Easter morning

[`public/images/garden-dawn.webp`](../public/images/garden-dawn.webp)

Two women discover the empty tomb.

```text
Use case: illustration-story. Create a single, finished, full-bleed square 1:1 illustration for Cadence, a beautifully crafted Catholic daybook. Exceptional hand-placed pixel art with rich, luminous jewel colors and cinematic lighting, like the very finest 32-bit narrative adventure game. Graphic, clean clusters of visible square pixels with stepped contours and selective tiny sparkling highlights, elegant readable silhouettes, dimensional color ramps. Emotional, joyful and reverent. No blur, no painterly smears, no 3D rendering, no chibi or anime. No lettering, no type, no marks, no logos, no borders, no UI. Composed to read immediately at 390px square. Keep essential imagery out of the bottom 12 percent which will softly fade into navy in the app.
Easter morning, the moment the women discover the tomb is empty, Luke 24. At first light in an exquisite flowering hillside garden outside Jerusalem. The central subject is a sunlit ancient Judean rock-cut tomb with a clearly OPEN rectangular entrance cut into warm limestone, glowing gold light spilling out, an EMPTY stone bench inside with a folded white linen cloth bathed in the first sunbeams. A massive circular stone has rolled conspicuously aside to the right of the opening, no longer blocking it. Two female disciples small in scale, shown from behind at the far left, one in garnet with a cream veil and the other in teal with a blue veil, holding a small vessel of spices and looking toward the entrance with awe. On the upper left a glorious rising golden sun sends rays through a peach, cornflower-blue and rose sky, soft mountains in the distance. A branch of vivid pink blossoms cascades from the upper right, falling petals, a stone path, large white Easter lilies in the immediate foreground with deep emerald foliage. Golden flecks of light kiss the flowers. An overwhelming sense of beauty, discovery and hope, a joyful burst of spring. No body in the tomb, no people inside, no other human figures, no modern objects.
```

### A candle in the chapel

[`public/images/oratory.webp`](../public/images/oratory.webp)

A candle and rosary beneath a rose window.

```text
Use case: illustration-story. Create a single, finished, full-bleed square 1:1 illustration for Cadence, a beautifully crafted Catholic daybook. Exceptional hand-placed pixel art with rich, luminous jewel colors and cinematic lighting, like the very finest 32-bit narrative adventure game. Graphic, clean clusters of visible square pixels with stepped contours and selective tiny sparkling highlights, elegant readable silhouettes, dimensional color ramps. Emotional, joyful and reverent. No blur, no painterly smears, no 3D rendering, no chibi or anime. No lettering, no type, no marks, no logos, no borders, no UI. Composed to read immediately at 390px square. Keep essential imagery out of the bottom 12 percent which will softly fade into navy in the app.
An intimate Catholic chapel at blue hour, seen from a kneeler. Strictly centered, beautifully symmetrical composition. In the middle foreground a single large, lit, ivory beeswax pillar candle in a simple brass holder rests on a dark wooden prayer rail with a small strand of dark wooden rosary beads and one simple golden Latin cross on a fine chain lying beside the candle. Candle fully visible; the ONE luminous golden teardrop flame is exactly in the middle of the square at x=50%, y=50%, with a deep indigo background immediately around it. Above it, a breathtaking intricate circular stained-glass rose window with luminous sapphire, amethyst, carmine and honey-gold glass arranged in a beautiful radial pattern and a small plain gold cross at its very center, set high in a gothic stone arch of the chapel, visible in full within the upper 40 percent of the picture. Magical shafts of violet, blue and golden light through stained glass, a few motes of glowing dust, distant carved wooden pews, deep twilight indigo shadows at edges and a warm pool of rich golden light around the votive. Let the silence of a beautiful church come through. Exquisite, readable still life. No people, no other candles, no written words.
```

### Gethsemane

[`public/images/gethsemane.webp`](../public/images/gethsemane.webp)

Jesus prays in the garden.

```text
Use case: illustration-story. Create a single, finished, full-bleed square 1:1 illustration for Cadence, a beautifully crafted Catholic daybook. Exceptional hand-placed pixel art with rich, luminous jewel colors and cinematic lighting, like the very finest 32-bit narrative adventure game. Graphic, clean clusters of visible square pixels with stepped contours and selective tiny sparkling highlights, elegant readable silhouettes, dimensional color ramps. Emotional, joyful and reverent. No blur, no painterly smears, no 3D rendering, no chibi or anime. No lettering, no type, no marks, no logos, no borders, no UI. Composed to read immediately at 390px square. Keep essential imagery out of the bottom 12 percent which will softly fade into navy in the app.
Lent, Christ praying in the Garden of Gethsemane at night. A powerful intimate image of Jesus as a young Middle Eastern man with warm olive skin, a dark brown beard and shoulder-length wavy dark hair. Jesus is shown in three-quarter profile, eyes closed, head bowed in quiet prayer, kneeling in a cream-colored robe and a deep burgundy outer cloak with his clasped hands resting on a rough stone. A delicate gold circle halo sits behind his head. His face is the clear focus just right of center. A silver moonbeam falls on his brow through the twisting ancient olive branches framing the picture, a few dark violet wildflowers at his feet. In the distance across the valley are tiny soft gold lights in the walled city of ancient Jerusalem under an indigo starry sky. Quiet, solemn and deeply human, sad with a thread of hope. Only Jesus in this image. No other people. No text or symbols besides the halo.
```

### The shore of Galilee

[`public/images/galilee.webp`](../public/images/galilee.webp)

Jesus offers his hand by the fishing boats.

```text
Use case: illustration-story. Create a single, finished, full-bleed square 1:1 illustration for Cadence, a beautifully crafted Catholic daybook. Exceptional hand-placed pixel art with rich, luminous jewel colors and cinematic lighting, like the very finest 32-bit narrative adventure game. Graphic, clean clusters of visible square pixels with stepped contours and selective tiny sparkling highlights, elegant readable silhouettes, dimensional color ramps. Emotional, joyful and reverent. No blur, no painterly smears, no 3D rendering, no chibi or anime. No lettering, no type, no marks, no logos, no borders, no UI. Composed to read immediately at 390px square. Keep essential imagery out of the bottom 12 percent which will softly fade into navy in the app.
An unforgettable moment on the shore of the Sea of Galilee. Jesus of Nazareth in a radiant ivory tunic with a beautiful deep teal-blue mantle draped naturally over one shoulder, a kind young Middle Eastern man with dark wavy shoulder-length hair and a dark brown beard, looks at us with an affectionate smile and extends an open hand, a gentle invitation to follow him. Near life-size waist-up view, looking directly at the viewer, face just right of center at 57% width. Thin delicate golden circle halo behind his head. To his left a small wooden first-century fishing boat with folded linen sail and nets pulled up at a rocky shoreline. Low sun rises over the sparkling turquoise lake and illuminates the waves in a golden path. Olive trees and clusters of poppies, distant layered blue hills beneath a peach dawn sky. Warmth, humanity, quiet companionship, a breeze coming off the lake. Just one human figure. Anatomically sound hands in natural perspective. No symbols besides halo.
```

### The Annunciation

[`public/images/annunciation.webp`](../public/images/annunciation.webp)

Gabriel offers Mary a stem of lilies at dawn.

```text
Use case: illustration-story. Create a single, finished, full-bleed square 1:1 illustration for Cadence, a beautifully crafted Catholic daybook. Exceptional hand-placed pixel art with rich, luminous jewel colors and cinematic lighting, like the very finest 32-bit narrative adventure game. Graphic, clean clusters of visible square pixels with stepped contours and selective tiny sparkling highlights, elegant readable silhouettes, dimensional color ramps. Emotional, joyful and reverent. No blur, no painterly smears, no 3D rendering, no chibi or anime. No lettering, no type, no marks, no logos, no borders, no UI. Composed to read immediately at 390px square. Keep essential imagery out of the bottom 12 percent which will softly fade into navy in the app.
The Annunciation in Nazareth. An intimate and extremely beautiful moment of wonder. On the right at about 63 percent across is the Virgin Mary, a young adult Middle Eastern woman with deep brown eyes in a deep sapphire blue veil with an ivory under-veil over a carmine rose dress, one hand over her heart. A slender luminous gold halo behind her head. She gently raises her eyes in wonder to the archangel Gabriel at left. Gabriel, a graceful young adult angel in gold-trimmed ivory robes with a magnificent white feathered wing arching behind him, bows his head and offers a single stem of white lilies, the flowers at center. Show the two faces clearly, prominent and expressive, mid-height of the frame. An ancient arched stone window behind them looks out over the tiny hillside rooftops of Nazareth as dawn breaks in pastel rose, lavender and apricot. Tactile weathered golden stone, blue shadows and delicate white and honey-gold rays of light coming from above. The visual focus is the warm dialogue between their two faces. An understated moment of awe. No baby, no other people, no words anywhere, square. Keep faces away from the left and right edges.
```

### The Visitation

[`public/images/visitation.webp`](../public/images/visitation.webp)

Mary and Elizabeth embrace in the hill country.

```text
Use case: illustration-story. Create a single, finished, full-bleed square 1:1 illustration for Cadence, a beautifully crafted Catholic daybook. Exceptional hand-placed pixel art with rich, luminous jewel colors and cinematic lighting, like the very finest 32-bit narrative adventure game. Graphic, clean clusters of visible square pixels with stepped contours and selective tiny sparkling highlights, elegant readable silhouettes, dimensional color ramps. Emotional, joyful and reverent. No blur, no painterly smears, no 3D rendering, no chibi or anime. No lettering, no type, no marks, no logos, no borders, no UI. Composed to read immediately at 390px square. Keep essential imagery out of the bottom 12 percent which will softly fade into navy in the app.
The Visitation, Elizabeth joyfully greeting Mary at the gate of a bright hill country village in Judea on a summer day. A close, infinitely warm, humane embrace. Compose the two beautifully expressive profiles of the women close to one another in the central half of the image. Mary on the right, a young adult Middle Eastern woman with warm olive skin, deep brown eyes, a deep sapphire blue veil, ivory under-veil, and carmine rose dress, a slender luminous gold circle halo behind her head. On the left Elizabeth, a much older Middle Eastern woman in a soft saffron and cream head covering, greying hair, kind smile lines and a rich plum robe. Both smile at each other with genuine joy, eyes almost closed, their foreheads nearly touching as they embrace. Hands on each other's upper arms. Frame them with a grapevine trellis, magenta bougainvillea and pale sandstone. In the distance ancient cream houses and terraced olive groves under a vivid clear cerulean sky. Rim light from the sun, blue and violet shadow, lush green leaves, tiny flowers. Only two women, no children, no infants, no jewelry, no words. A tender intimate portrait, square. Leave the upper right corner free of faces for a close button that will be added separately.
```

### At the door

[`public/images/at-the-door.webp`](../public/images/at-the-door.webp)

Joseph knocks on a door in Bethlehem as Mary waits.

```text
Use case: illustration-story. Create a single, finished, full-bleed square 1:1 illustration for Cadence, a beautifully crafted Catholic daybook. Exceptional hand-placed pixel art with rich, luminous jewel colors and cinematic lighting, like the very finest 32-bit narrative adventure game. Graphic, clean clusters of visible square pixels with stepped contours and selective tiny sparkling highlights, elegant readable silhouettes, dimensional color ramps. Emotional, joyful and reverent. No blur, no painterly smears, no 3D rendering, no chibi or anime. No lettering, no type, no marks, no logos, no borders, no UI. Composed to read immediately at 390px square. Keep essential imagery out of the bottom 12 percent which will softly fade into navy in the app.
Advent in Bethlehem. Joseph and the expectant Virgin Mary arrive at a doorway just before the birth of Jesus. A cozy, intimate lantern-lit scene in an ancient hillside town on the deepest royal blue night. A picture of hospitality. At the right, a slightly open heavy wooden door with iron hinges spills the warm light of a hearth onto a broad worn sandstone threshold. Just left of the door, warmly lit from the right, Joseph, adult Middle Eastern man with short dark hair and a short black beard, ochre-brown cloak over a sand linen tunic, raises his knuckles to knock. Seen in profile. Beside him closer to center, expectant Mary, a young adult Middle Eastern woman in a sapphire blue veil with an ivory lining over a carmine dress. A slender circle of golden light halos her head. A gentle small gray donkey with alert ears stands behind Mary on the lower left carrying a rolled blanket. Fine clear faces at the middle of the picture. Thin steps, clay pots, golden brass lamp, glimpses of clustered ancient sandstone houses picked out with dots of warm light down the hill through the narrow street, a single radiant star in the deep ultramarine sky. The cool light from the street meets the golden glow of the door, breathtaking and tender. Two people only, no baby yet. No signs or words anywhere.
```

### The Good Shepherd

[`public/images/shepherd.webp`](../public/images/shepherd.webp)

The Good Shepherd holds a lamb close.

```text
Use case: illustration-story. Create a single, finished, full-bleed square 1:1 illustration for Cadence, a beautifully crafted Catholic daybook. Exceptional hand-placed pixel art with rich, luminous jewel colors and cinematic lighting, like the very finest 32-bit narrative adventure game. Graphic, clean clusters of visible square pixels with stepped contours and selective tiny sparkling highlights, elegant readable silhouettes, dimensional color ramps. Emotional, joyful and reverent. No blur, no painterly smears, no 3D rendering, no chibi or anime. No lettering, no type, no marks, no logos, no borders, no UI. Composed to read immediately at 390px square. Keep essential imagery out of the bottom 12 percent which will softly fade into navy in the app.
The Good Shepherd. Close portrait on a grassy hillside at sunset. Jesus, a young adult Middle Eastern man with olive skin, short dark brown beard, shoulder-length wavy dark hair, wearing a cream linen robe and a deep crimson cloak with a thin circle halo of gold behind his head, gently cradles a small lost white lamb in his arms against his chest. He bows his head with an expression of profound relief and tenderness. The little lamb with alert ears looks up towards his face. His cheek is close to its soft forehead. Portrait faces and lamb in the middle 55 percent of the image, Jesus just right of center, the lamb's face just left of center. Golden sun behind them gilding the curls of wool and Christ's hair. A few distant sheep grazing on rolling verdant green hills above a deep blue lake, mountains fading into lilac and peach clouds. Tiny daisies and tall grasses sway in the foreground. A scene you could look into forever, with a feeling of being safe and loved. No other people, no text. Keep the upper corners free of faces.
```

### Five loaves and two fish

[`public/images/loaves.webp`](../public/images/loaves.webp)

A basket holds five loaves and two fish beside the Sea of Galilee.

```text
Use case: illustration-story. Create a single, finished, full-bleed square 1:1 illustration for Cadence, a beautifully crafted Catholic daybook. Exceptional hand-placed pixel art with rich, luminous jewel colors and cinematic lighting, like the very finest 32-bit narrative adventure game. Graphic, clean clusters of visible square pixels with stepped contours and selective tiny sparkling highlights, elegant readable silhouettes, dimensional color ramps. Emotional, joyful and reverent. No blur, no painterly smears, no 3D rendering, no chibi or anime. No lettering, no type, no marks, no logos, no borders, no UI. Composed to read immediately at 390px square. Keep essential imagery out of the bottom 12 percent which will softly fade into navy in the app.
The miracle of the loaves and fishes, John 6. A glorious, quietly abundant biblical still life in the Galilean hills. The foreground focus, in the center of the square frame, a round low basket of golden handwoven willow resting on a grassy rock. In it are EXACTLY FIVE small individual golden barley loaves in a loose pyramid, with clear separation so one can count each. Tucked in front of them are EXACTLY TWO small whole silver-blue freshwater fish on a deep blue and white striped linen cloth. Artful, rustic, humble and warm, not a feast yet. No other food. Golden sun highlights on crisp bread crust and silvery scales. Early spring. Around the basket are white and red wildflowers and blades of grass in a soft breeze. In the background the bright blue Sea of Galilee, tiny fishing boat, sunbeams coming through green olive branches from the top left, and layers of distant mountains in blue and violet. The closeup basket is large and clearly legible even as a thumbnail. Keep the two fish and the five loaves all in the middle of the scene, completely visible. No people, no lettering, no modern objects.
```

### Pentecost

[`public/images/pentecost.webp`](../public/images/pentecost.webp)

The Holy Spirit descends on Mary and the disciples.

```text
Use case: illustration-story. Create a single, finished, full-bleed square 1:1 illustration for Cadence, a beautifully crafted Catholic daybook. Exceptional hand-placed pixel art with rich, luminous jewel colors and cinematic lighting, like the very finest 32-bit narrative adventure game. Graphic, clean clusters of visible square pixels with stepped contours and selective tiny sparkling highlights, elegant readable silhouettes, dimensional color ramps. Emotional, joyful and reverent. No blur, no painterly smears, no 3D rendering, no chibi or anime. No lettering, no type, no marks, no logos, no borders, no UI. Composed to read immediately at 390px square. Keep essential imagery out of the bottom 12 percent which will softly fade into navy in the app.
Pentecost, the coming of the Holy Spirit in the upper room, rendered as a tender Catholic sacred icon in the style of the other Cadence pixel art. Compose a very clear and balanced square image for a devotional. At center the Virgin Mary as a mature Middle Eastern woman, a serene joyful face turned upward, wearing a deep sapphire blue mantle, with a thin luminous golden halo, hands open and relaxed in prayer at chest level. Two adult male apostles, one on either side, with beards and ochre and emerald robes, look up toward the light in awe. The three prominent faces grouped tightly across the middle third by height. High at the center a small brilliant white dove seen from the front with wings extended against rich vermilion and gold rays cascading down in the shadow of an ancient stone arch. Above each of the three figures a single small, distinct teardrop of golden flame hovers in midair like a luminous jewel. The room is deep indigo at the edges, warm gold and glowing fire orange pours in from above. Precious mosaic feeling, the room is peaceful, faces expressive and human. Upper room in Jerusalem circa AD 33. Exactly three visible people. No burning clothing, no smoke, no danger or distress, no clutter, no lettering. The blue of Mary's mantle and the downward shower of light make a powerful graphic shape. Keep the dove low enough to be completely visible in a centered 4:3 crop.
```

### Sabbath rest

[`public/images/training-sabbath.webp`](../public/images/training-sabbath.webp)

A bench overlooking an island chapel.

```text
Use case: illustration-story. Create a full-bleed, SQUARE 1:1 finished pixel art illustration for the daily movement cards of a beautiful Catholic daybook. Exquisite hand-placed pixel clusters, the very best 32-bit adventure game environment art, strong authentic stepped pixel edges and clean color ramps, brilliant light and very deep blue-violet shadow values. Feels tactile, magical, alive and inviting. An iconic composition with a clear striking center, strong contrast, designed to be instantly legible even on a small screen. Main subject sits slightly right of center, between 45 and 80 percent of the image width. No UI, no letters, no visible typography, no logos, no signatures, no borders. No people. No photo look, no blurred painterly blending, no 3D. Sunday, a day of rest. An inviting rustic wooden bench on the RIGHT of a tranquil alpine lake surrounded by tiny white daisies and rich violet lupines, facing a glittering path of morning gold on the water and a whitewashed mountain chapel with a single bell tower and a cross on a pine-covered island in the middle distance. Warm golden sunrise lights up snow-capped peaks over blue layers of alpine forest, luminous golden-peach sky, blue reflections, a few dark pine boughs framing the sky. The lake is still. The air is clear. Quiet awe. Give the bench and chapel clear silhouettes.
```

### The lakeside court

[`public/images/training-pickup.webp`](../public/images/training-pickup.webp)

An outdoor court at sunset.

```text
Use case: illustration-story. Create a full-bleed, SQUARE 1:1 finished pixel art illustration for the daily movement cards of a beautiful Catholic daybook. Exquisite hand-placed pixel clusters, the very best 32-bit adventure game environment art, strong authentic stepped pixel edges and clean color ramps, brilliant light and very deep blue-violet shadow values. Feels tactile, magical, alive and inviting. An iconic composition with a clear striking center, strong contrast, designed to be instantly legible even on a small screen. Main subject sits slightly right of center, between 45 and 80 percent of the image width. No UI, no letters, no visible typography, no logos, no signatures, no borders. No people. No photo look, no blurred painterly blending, no 3D. Pickup basketball at golden hour. A welcoming outdoor park basketball court at the edge of a lakeside mountain town. One handsome American vintage outdoor basketball hoop, rectangular pale backboard and red rim with a white net framed against the amber sky in the right half. In the lower foreground one clearly visible large warm orange pebbled basketball with correct dark curved seams sitting on a painted line on the court. Streaks of warm sunlight and blue shadows sweep the court. Golden sunset, a distant mountain ridgeline with pink fluffy clouds, dark green maple foliage at the edges and distant firs. A nostalgic feeling of the last perfect game of the day. No second ball, no second hoop, no equipment clutter.
```

### Morning strength

[`public/images/training-strength.webp`](../public/images/training-strength.webp)

Morning light on a pair of dumbbells.

```text
Use case: illustration-story. Create a full-bleed, SQUARE 1:1 finished pixel art illustration for the daily movement cards of a beautiful Catholic daybook. Exquisite hand-placed pixel clusters, the very best 32-bit adventure game environment art, strong authentic stepped pixel edges and clean color ramps, brilliant light and very deep blue-violet shadow values. Feels tactile, magical, alive and inviting. An iconic composition with a clear striking center, strong contrast, designed to be instantly legible even on a small screen. Main subject sits slightly right of center, between 45 and 80 percent of the image width. No UI, no letters, no visible typography, no logos, no signatures, no borders. No people. No photo look, no blurred painterly blending, no 3D. Strength day. A handsome close-up still life on the amber plank floor of a mountain lodge training room. Low angle. An unmistakable pair of beautifully rendered matching charcoal hex dumbbells with clean metal grips resting parallel, at a slight diagonal in perspective, on the right half of the floor, golden light on their upper edges. A neatly folded dark teal gym towel beside them. Through a big open picture window immediately behind them are dark pine trees and sunlit mountain peaks. Strong long shafts of autumn gold sunshine across the floor from the upper right, striking highlights and cast shadows. Inviting fitness atmosphere and clean silhouettes. No extra equipment. No numerals or weight markings.
```

### The village steps

[`public/images/training-steps.webp`](../public/images/training-steps.webp)

Flower-lined steps to a village church by the sea.

```text
Use case: illustration-story. Create a full-bleed, SQUARE 1:1 finished pixel art illustration for the daily movement cards of a beautiful Catholic daybook. Exquisite hand-placed pixel clusters, the very best 32-bit adventure game environment art, strong authentic stepped pixel edges and clean color ramps, brilliant light and very deep blue-violet shadow values. Feels tactile, magical, alive and inviting. An iconic composition with a clear striking center, strong contrast, designed to be instantly legible even on a small screen. Main subject sits slightly right of center, between 45 and 80 percent of the image width. No UI, no letters, no visible typography, no logos, no signatures, no borders. No people. No photo look, no blurred painterly blending, no 3D. Today's invitation is to use your legs. A beautiful, sun-drenched village on the Italian coast in the early morning. Low viewpoint looking up a short set of broad, welcoming, timeworn terracotta and pale limestone steps between white stucco walls that lead to a beautiful little yellow church with a blue tiled dome, simple white cross and bell tower, near the center and one third down from the top. A small arched opening beside the church reveals a stunningly turquoise Mediterranean sea and a tiny sailboat. Ruby magenta bougainvillea cascades down a high wall on the right. Lemon branches, blue and white ceramic flower pots with coral geraniums, an iron handrail, sunlight pooling on the stairs, dramatic deep violet and sea-blue reflected shadows and a clear bright sky. In the foreground on the steps sits a single small teal reusable water bottle, as a subtle sign of an active morning. A vivid inviting picture of a place where you'd love to move. Concentrate on the sunlit stairs and bell tower, not the bottle. No visible labels, no words.
```

### The forest path

[`public/images/training-trail.webp`](../public/images/training-trail.webp)

A footbridge on a woodland trail.

```text
Use case: illustration-story. Create a full-bleed, SQUARE 1:1 finished pixel art illustration for the daily movement cards of a beautiful Catholic daybook. Exquisite hand-placed pixel clusters, the very best 32-bit adventure game environment art, strong authentic stepped pixel edges and clean color ramps, brilliant light and very deep blue-violet shadow values. Feels tactile, magical, alive and inviting. An iconic composition with a clear striking center, strong contrast, designed to be instantly legible even on a small screen. Main subject sits slightly right of center, between 45 and 80 percent of the image width. No UI, no letters, no visible typography, no logos, no signatures, no borders. No people. No photo look, no blurred painterly blending, no 3D. Today's invitation is a run or a walk outside. A freshly sunlit, welcoming golden woodland trail winds upward from the lower right corner toward a little wooden footbridge beside a sparkling kingfisher blue stream, curving between tall firs. Light splashes across it in golden bands. A single unlettered wooden arrow trail sign stands beside the path. Tall spires of pink wildflowers and a few bright fireflies hug the verge. Huge magical shafts of sunlight through the forest canopy, sun catching the tops of ferns, spruce, jade, teal and gold with silver distant mountaintops peeking through the trees. Make the path itself the hero. A real place one would love to go for a walk.
```

### Evening strength

[`public/images/training-iron.webp`](../public/images/training-iron.webp)

Kettlebells on a terrace above the river at dusk.

```text
Use case: illustration-story. Create a full-bleed, SQUARE 1:1 finished pixel art illustration for the daily movement cards of a beautiful Catholic daybook. Exquisite hand-placed pixel clusters, the very best 32-bit adventure game environment art, strong authentic stepped pixel edges and clean color ramps, brilliant light and very deep blue-violet shadow values. Feels tactile, magical, alive and inviting. An iconic composition with a clear striking center, strong contrast, designed to be instantly legible even on a small screen. Main subject sits slightly right of center, between 45 and 80 percent of the image width. No UI, no letters, no visible typography, no logos, no signatures, no borders. No people. No photo look, no blurred painterly blending, no 3D. Friday. A small open-air weight training terrace in a brick building above a gently glowing city at the end of the day. An iconic still life. In the center foreground slightly right, two graduated dark navy cast iron kettlebells on an old wooden floor: one very large bell in the front, one smaller bell behind and off to the left, absolutely accurate classic kettlebell shape with one clean loop handle and a round base, fantastic violet and orange rim light. One neatly folded sea-green gym towel on the left. An open arched brick window overlooking a magical violet riverside town at sunset with one distinctive Romanesque cathedral spire, its tiny gold cross visible against a magnificent apricot sky. A few early evening stars. Small golden lights in the town reflecting in the water. The kettlebell silhouette is very clear against the sunset, forms a focal point at the center and fills almost half the image. Moody but inviting sunset workout, glints of light outlining the metal, timber, ivy at the edge of the arch, no other equipment, no labels or numbers anywhere. Balanced, calm, and enticing.
```

### The summit cross

[`public/images/training-summit.webp`](../public/images/training-summit.webp)

The path to a summit cross.

```text
Use case: illustration-story. Create a full-bleed, SQUARE 1:1 finished pixel art illustration for the daily movement cards of a beautiful Catholic daybook. Exquisite hand-placed pixel clusters, the very best 32-bit adventure game environment art, strong authentic stepped pixel edges and clean color ramps, brilliant light and very deep blue-violet shadow values. Feels tactile, magical, alive and inviting. An iconic composition with a clear striking center, strong contrast, designed to be instantly legible even on a small screen. Main subject sits slightly right of center, between 45 and 80 percent of the image width. No UI, no letters, no visible typography, no logos, no signatures, no borders. No people. No photo look, no blurred painterly blending, no 3D. Today's invitation is an uphill walk. An epic view high above a cloud-filled alpine valley, a steep narrow trail with rocky steps and a rustic wooden rail winds in a clear S-curve from the lower right across a grassy slope to a summit lookout crowned by a simple tall wooden Latin summit cross in the middle right of the image. A few bright red alpine wildflowers, rich green meadows, white clouds far below, layered ultramarine blue mountain ridges recede into peach-gold morning light. Tops of distant snowy peaks catching the first golden sun. Sense of exertion and reward, a place you can imagine climbing. The ascent must be clear even at postage stamp size.
```

## App icon — First Light

The opaque 1024px master lives in `ios/Assets.xcassets/AppIcon.appiconset/Cadence.png`. Run `node scripts/app-icons.mjs` with Sharp installed to export the 180px Apple touch icon and the 192px and 512px web icons. The full-bleed composition keeps the cross inside the central safe circle for maskable launchers. The hand-drawn `public/favicon.svg` thickens the cross and simplifies the path at browser-tab sizes. The script also copies it to the existing `/icon.svg` and `/cadence-mark.svg` URLs.

The original square illustration was generated with built-in OpenAI ImageGen and resized to 1024px with Sharp using this prompt.

```text
Use case: logo-brand. Square 1:1 full-bleed artwork master for the iPhone app Cadence, a Catholic daybook about a pilgrimage through the seasons. Create one exceptionally beautiful, instantly recognizable illustrated app icon, bold at 48 px. A large luminous warm ivory-gold Latin cross rises at the center on the crest of a rolling hill, its upright a simple straight substantial bar with the crossbar in the upper third. A wide warm gold ribbon of light from the lower foreground sweeps in one beautiful, generous C-shaped bend through rich layered indigo and violet hills to meet the foot of the cross. Behind the cross is a round radiant apricot sun low at the horizon with a soft coral afterglow fading up into deep ultramarine twilight and just three small four-point gold stars. The white-hot cross should be very clear against the sky extending above the sun into the dark. Express quiet hope and warmth. Art direction: a jewel-like modern screen-printed travel poster, elegant custom graphic shapes, luxurious subtle luminous gradient shading, deliberate flowing curves, a few tiny accents of light, confident uncluttered silhouette, generous negative space. A single strong focal point. No lettering, no people, no buildings, no trees, no outlines, no decorative frame. The cross should be large, about 40 percent of the canvas height, top at 16 percent from top. Completely fill the square to all four corners with sky and hills, path continues beyond bottom edge. Flat square source image, absolutely no rounded corners, no border or margin, no external shadows, no mockup.
```
