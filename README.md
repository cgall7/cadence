# Cadence

Cadence is a Catholic daybook for iPhone and the web. It gives you a spiritual practice and a physical commitment for each season of the Church year. Open it on an ordinary Tuesday and you can see what to practice today, adapt it to your circumstances, and record what you did.

## The vision

A person beginning Advent should be able to start that morning. Cadence supplies the plan. Each season has its own rhythm, from preparation in Advent to celebration at Christmas. The illustrated trail gives those changes a place in the landscape, while the daily checklist keeps the practice close at hand.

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
