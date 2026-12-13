# Cadence verification

## Daybook, Journey and celebrations — 2026-12-13

Use a fresh browser profile for tests. The daybook uses the U.S. Catholic calendar and Eastern civil dates. The walkthrough fixes time inside each test page and keeps test records isolated. No system date change or existing profile is needed.

From the repository root, run the following checks with Node 22.13 or newer.

```sh
npm run install:ci
npm run lint
./node_modules/.bin/tsc --noEmit
npm test
npm run build
npm start -- --port 48298
```

With the production server running, use a second terminal. The optional walkthrough uses an installed Chrome and Playwright’s WebKit. Playwright can live in a separate temporary folder.

```sh
qa=$(mktemp -d)
npm install --prefix "$qa" --no-save playwright@1.65.1
"$qa/node_modules/.bin/playwright" install webkit
NODE_PATH="$qa/node_modules" node tests/feasts-browser.mjs http://127.0.0.1:48298/
NODE_PATH="$qa/node_modules" node tests/feasts-browser.mjs http://127.0.0.1:48298/ webkit
```

### User journeys

- Start with a fresh Advent 2026 day. Check the daily invitation, open both demos, tap their illustrations, try the bells and complete a choice. Confirm the original check-in and storage snapshot are unchanged. Escape closes a story.
- Switch to the family routine. A saved day keeps its wording when switching plans. Earlier Advent records, including existing private notes, reopen in the full program. Enter a reflection, revisit it in Progress and clear it. A failed save must leave an editable draft with a working retry.
- Travel to all nine stops. Try the first stop, an interrupted trip, a different Church year, a date jump and the season list. On wide screens the map and index share a view. Check the return focus and reduced motion. December 17 keeps Christmas practices closed and December 18 allows preparation. Future checks stay disabled.
- Visit December 25, 2026 and March 28, 2027. Save a story choice twice. The same one-day practice appears once. Mark the daily action, the gift and movement, reload, open the day through Progress and undo the daily action. Movement and the gift must remain checked.
- In Chrome, reopen the app offline after the worker takes control. Visit both stories and verify every scene loads. Open Journey and both forms of the journal URL. WebKit runs the online walkthrough separately.

### iPhone release checks

Follow [iPhone packaging](IPHONE.md). Create the ZIP from the same running production server. Set `CADENCE_SIMULATOR_ID` to the identifier of a dedicated iPhone simulator from `xcrun simctl list devices available`.

```sh
node scripts/package-iphone.mjs http://127.0.0.1:48298/
xcodebuild -project ios/Cadence.xcodeproj -scheme Cadence -configuration Release \
  -destination "platform=iOS Simulator,id=$CADENCE_SIMULATOR_ID" \
  -derivedDataPath outputs/xcode -parallel-testing-enabled NO \
  -only-testing:DaybookTests test
```

The two UI tests use native accessibility labels to complete both demos, visit all nine stops and switch tabs. Confirm that the production ZIP, simulator build and iOS archive contain the same browser assets. A Release simulator launch and an unsigned device archive test the bundle. Before distributing, use an approved signing team and validate installation and update on a physical iPhone, including first launch offline, retained records, VoiceOver, Dynamic Type, Reduce Motion, haptics, audio and the share sheet. Confirm the liturgical text and selected calendar with an editorial reviewer.

## Earlier journal verification — 2026-10-30

This guide covers the earlier health journal at `/journal`.

63 automated checks cover data validation and decimal totals, calendar and unit conversion, encrypted backup tampering and wrong passwords, privacy endpoints, legacy migration isolation and rollback, and service-worker preparation/update/offline behavior. TypeScript and the production build pass.

Browser walkthroughs used synthetic local journals. Checked first-run setup, library portions, custom foods, delete and undo, water correction, activity logging, weight check-ins and unit changes, goals and habits, date navigation, keyboard focus in dialogs, backup download, wrong-password errors, restore consent and replacement, cross-window conflict handling, and Maple consent reset when the preview changes. No health records were sent to Maple.

Responsive checks covered 320 px and 375 px phone layouts and a 1707 px desktop. The latest production build was prepared offline, the preview server stopped, and the app reloaded to verify that local changes persist without the server.

These checks do not guarantee the absence of every bug. A physical iPhone Home Screen installation, iOS Files/share-sheet behavior, VoiceOver, and long-term storage eviction still require device-level validation.
