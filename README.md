# Cadence

**What Lent asks us to give up, Easter teaches us to give away.** Time for someone who needs company. A place at the table. The joy of the Resurrection, shared over a meal that lasts all afternoon.

Cadence is a Catholic daybook for iPhone and the web. Each season brings a spiritual practice and a physical commitment you can make your own. Follow the illustrated trail through the Church year, then open Today and take the next small step toward Christ.

## Why I built Cadence

I wanted the Church calendar to shape the way I live on a Tuesday. In Lent, that might mean putting my phone away at lunch and giving someone my full attention. When Easter comes, I want to bring as much intention to the feast as I brought to the fast. Who could I invite over? What would it look like to celebrate the Resurrection for all fifty days?

I built Cadence because I believe there’s joy and fulfillment in learning to do both well. Sacrifice makes room in my life for Christ and for the person in front of me. Celebration gives me a way to share what I’ve received. Advent invites me to wait, Christmas to welcome, and Ordinary Time to keep showing up long after the decorations come down.

Every season offers another chance to grow closer to Christ. My hope is that you can open Cadence wherever you are in the year and find one commitment worth keeping today.

## Inside the daybook

- **Today** shows the dated practices and lets you check them off.
- **Journey** follows the U.S. Roman Catholic liturgical year from Advent. Explore Christmas, Lent, Easter and Ordinary Time, including the Triduum landmark and St. Michael’s Lent, a Franciscan devotion within Ordinary Time. Begin a season with its suggested commitments or edit one for the rest of that season. Earlier check-ins keep their wording.
- **Training** offers a movement challenge for the day, with a weekly view and one check to record completion.
- **Progress** lets you revisit a recorded day and see your practices over time.

## Run Cadence

Use Node 22.13 or newer. Run the following from the repository root.

```sh
npm run install:ci
npm run dev -- --hostname 127.0.0.1
```

Run `npm test` for the automated suite. For offline testing, run `npm run build` followed by `npm start`. The iPhone project bundles the daybook for offline use. Check-ins and personal commitments are stored on the device. [iPhone setup and packaging](docs/IPHONE.md)

The earlier food and movement journal is available at `/journal` with its own storage and backup format. [Legacy journal and migration guide](docs/LEGACY_JOURNAL.md)
