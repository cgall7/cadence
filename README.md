# Cadence

Cadence is a liturgical daybook for iPhone. Open Today to check off prayer, movement, reading, and family commitments. The Advent 2026 program runs November 29 through December 24 in America/New_York. Calendar opens any date, Training shows a daily movement challenge to check off, and Progress summarizes the season. Add personal commitments with their own start and end dates under Progress.

Advent entries and seasonal routines stay in local browser storage. Device, backups and observances exports a readable JSON file for transfer or recovery. The earlier food and movement journal keeps its separate IndexedDB store and encrypted backups at /journal. See [iPhone setup](docs/IPHONE.md).

## Previous health journal

An iPhone-friendly PWA for food, calories and macros, movement, hydration, weight, and personal goals. The active journal is stored on the current device in IndexedDB. The app shell can be prepared for offline use; backups are encrypted with a passphrase, and Maple sharing is chosen for each summary.

## Use

Open the app online, complete any private Site sign-in, and add it to the iPhone Home Screen. Allow the app to finish preparing offline assets before relying on it without a connection. Choose **Start tracking** to create a local journal with your goals. The initial example dashboard is not saved as personal data.

The five views are Today, Food diary, Activity, Progress, and Goals. Food library numbers are approximate; custom foods accept package-label values. Exercise calories are shown separately and do not increase the food target. Native Apple Health integration is not included.

Daily journal changes stay in IndexedDB; they do not call the hosted state API. A new browser/device may have a separate journal. Use encrypted backup and restore to move between installations.

## Backups and privacy

Create a password-protected `.formbackup` file from **Device & backups**, then save it to a location you control. Backups use AES-GCM-256 with PBKDF2-SHA-256 and independently generated salt and IV. Passwords and keys are not stored by the app or sent to its server. A forgotten password cannot be reset; keep it separately from your backup.

The active local journal itself is not app-level encrypted. Browser storage may be cleared or lost; requesting persistent storage does not replace backups. Backup and restore are explicit actions, not background cloud synchronization.

See [Maple sharing](docs/MAPLE.md). The user selects a date and categories, reviews the text, then chooses an iPhone share destination or copies it to paste into Maple. No journal data is shared merely by opening Cadence or its Maple screen.

## Hosted compatibility and migration

The Site remains private. Its MCP endpoint advertises only `get_connection_info`; all previous health-reading and health-writing tools fail closed, regardless of native identity or old Cadence bearer credentials. `/api/state` no longer accepts reads or writes. `/api/integration` no longer issues journal-access credentials.

`POST /api/legacy` provides an authenticated, same-origin, explicit migration path:

- `{ "action": "read" }` returns the old account snapshot and revision for the user's review.
- `{ "action": "delete", "expectedVersion": 1, "confirmation": "DELETE SERVER COPY" }` removes the exact reviewed hosted revision and its old integration key. It never runs automatically.

Existing hosted records are retained until the user explicitly removes them; new local records are never uploaded. D1 remains bound solely for this migration/revocation path. Schema migrations are unchanged.

## Run locally

Requires Node 22.13+. Install dependencies with the Sites helper (or `npm run install:ci` for standalone development), then use `npm run dev -- --hostname 127.0.0.1` for UI development. Use a production build and `npm start` when verifying the service worker and offline assets.

To test the optional legacy migration against a new local D1 database, build first and apply the existing migration once:

```sh
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_eminent_white_tiger.sql
```

The portable starter's local sign-in uses a separate test identity. Local data is not deployed. Never exercise migration deletion against production data merely to test it.

## Validation

```sh
npx tsc --noEmit
node --experimental-strip-types --test tests/*.test.ts tests/*.test.mjs
npm run build
```

`tests/http-integration.mjs` tests the previous cloud-journal architecture and is retained as historical development tooling; its write expectations no longer apply. Do not run it against the local-storage version.

## Main files

- `app/form-app.tsx`: responsive views and local journal interactions.
- `lib/local-journal.ts`: IndexedDB lifecycle and atomic revision checks.
- `lib/backup.ts`: password-protected backup encryption and restoration.
- `lib/journal-schema.ts`: portable journal validation.
- `lib/pwa.ts`, `public/sw.js`: offline preparation and cache handling.
- `app/api/legacy/route.ts`: intentional old-account import and removal.
- `app/mcp/route.ts`: data-free connection information only.

Photo credits are in `public/images/SOURCES.txt`.

## Cadence branding compatibility

Cadence was formerly named Form. Existing journals, `.formbackup` files, database keys, service-worker protocol markers, and the current app address remain compatible. New backup filenames begin with `cadence-`. The repository keeps its existing URL.
