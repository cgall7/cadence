# Cadence

**What Lent asks us to give up, Easter teaches us to give away.** Time for someone who needs company. A place at the table. The joy of the Resurrection, shared over a meal that lasts all afternoon.

Cadence is a Catholic daybook for iPhone and the web. Each season brings a spiritual practice and a physical commitment you can make your own. Follow the illustrated trail through the Church year, then open Today and take the next small step toward Christ.

## Why I built Cadence

I wanted the Church calendar to shape the way I live on a Tuesday. In Lent, that might mean putting my phone away at lunch and giving someone my full attention. When Easter comes, I want to bring as much intention to the feast as I brought to the fast. Who could I invite over? What would it look like to celebrate the Resurrection for all fifty days?

I built Cadence because I believe there’s joy and fulfillment in learning to do both well. Sacrifice makes room in my life for Christ and for the person in front of me. Celebration gives me a way to share what I’ve received. Advent invites me to wait, Christmas to welcome, and Ordinary Time to keep showing up long after the decorations come down.

Every season offers another chance to grow closer to Christ. My hope is that you can open Cadence wherever you are in the year and find one commitment worth keeping today.

## Inside the daybook

- **Today** gives you a place to start, a way to check off each practice and an optional private reflection. During Advent 2026, begin with one daily action or turn on the original family routine. Earlier installations with Advent entries keep their routine.
- **Journey** follows the U.S. Roman Catholic liturgical year from Advent. Explore Christmas, Lent, Easter and Ordinary Time, including the Triduum landmark and St. Michael’s Lent, a Franciscan devotion within Ordinary Time. Begin a season with its suggested commitments or edit one for the rest of that season. Earlier check-ins keep their wording.
- **Training** pairs movement with a prayer for the season. Tap **Ideas** for a gentler option and an intention to carry with you, or **Pray now** to open an illustrated prayer. Check either one on its own. The week shows movement and prayer together.
- **Progress** lets you revisit recorded days, review season history, create personal practices and check offline readiness under **This device**.

## Visit the celebrations

Open **Today → Demos** at any time. Follow the Magi to Bethlehem or step into the Easter garden and walk to Emmaus. Tap the artwork for stars or petals. The bell button turns on musical chimes just for that visit. Each story ends with a choice and a prayer. Finishing a demo leaves the date, practices and check-ins unchanged.

For direct links to Christmas, Easter, Journey or Training in the web edition, append `#demo/christmas`, `#demo/easter`, `#journey` or `#training` to the app’s root address.

During the actual season, enter the story from the large card in Today. Choose **Add to Today** to keep one practice for that day. A different invitation appears daily through the Baptism of the Lord at Christmas and Pentecost at Easter. Plans open seven days before each stop. Check-ins open on the day itself, at midnight Eastern.

## Move and pray

Open Training from Today or from a day in Journey. Sunday leaves room for rest. The other days rotate through pickup basketball, strength, a walk or run outside and an incline walk. A gentler option counts toward the same check. The Advent family movement check stays in sync.

The 72 short prayers follow weekly rhythms that change with the Church year. Holy Week and major feasts have their own prayers. Each reference points to a passage for reflection. The prayers are original meditations inspired by Scripture. **Amen · Mark complete** records your prayer. You can also pray on your own and tap **I prayed**. Close the guide at any point without saving. Tap a checked item to undo it.

Training stays separate from any seasonal commitments you choose in Journey. Progress counts days with movement, prayer and both. A day with both counts once in your recent journey and contributes two check-ins. The daily prayer never marks an Advent action, feast invitation or personal commitment for you.

Cadence keeps this information in the current app or browser on this device. Clearing website data or deleting the app can erase it. Using a different address or browser opens a separate copy. The health journal’s backup only covers that journal.

[Illustrations and production notes](docs/ILLUSTRATIONS.md)

## Run Cadence

Use Node 22.13 or newer. Run the following from the repository root.

```sh
npm run install:ci
npm run dev -- --hostname 127.0.0.1
```

Run `npm test` for the automated suite. See [verification steps](docs/QA.md) for the optional browser walkthrough. For offline testing, run `npm run build` followed by `npm start`. The iPhone project bundles the daybook for offline use. Check-ins and personal commitments are stored on the device. [iPhone setup and packaging](docs/IPHONE.md)

The earlier food and movement journal is available at `/journal` with its own storage and backup format. [Legacy journal and migration guide](docs/LEGACY_JOURNAL.md)
