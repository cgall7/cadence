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
NODE_PATH="$qa/node_modules" node tests/journey-map-browser.mjs http://127.0.0.1:48298/
NODE_PATH="$qa/node_modules" node tests/journey-map-browser.mjs http://127.0.0.1:48298/ webkit
NODE_PATH="$qa/node_modules" node --experimental-strip-types tests/training-browser.mjs http://127.0.0.1:48298/ chrome --offline --art
NODE_PATH="$qa/node_modules" node --experimental-strip-types tests/training-browser.mjs http://127.0.0.1:48298/ webkit --art
```

### User journeys

- Start with a fresh Advent 2026 day. Check the daily invitation, open both demos, tap their illustrations, try the bells and complete a choice. Confirm the original check-in and storage snapshot are unchanged. Escape closes a story.
- Switch to the family routine. A saved day keeps its wording when switching plans. Earlier Advent records, including existing private notes, reopen in the full program. Enter a reflection, revisit it in Progress and clear it. A failed save must leave an editable draft with a working retry.
- Travel to all nine stops. Try the first stop, an interrupted trip, a different Church year, a date jump and the season list. On wide screens the map and index share a view. Check the return focus and reduced motion. December 17 keeps Christmas practices closed and December 18 allows preparation. Future checks stay disabled.
- Visit December 25, 2026 and March 28, 2027. Save a story choice twice. The same one-day practice appears once. Mark the daily action, the gift and movement, reload, open the day through Progress and undo the daily action. Movement and the gift must remain checked.
- In Chrome, reopen the app offline after the worker takes control. Visit both stories and verify every scene loads. Open Journey and both forms of the journal URL. WebKit runs the online walkthrough separately.

### First Light

Start on Journey in a fresh profile during Advent. Tap List and find Easter by name. At default type size, both the Easter Triduum and Easter should be visible together before scrolling, even on a short screen. Check the dates and preview, then use Today to return directly to Advent. Enter Easter again with the keyboard. Escape should leave the ring on Easter, the star at Advent and focus on the Easter waypoint. Repeat after changing the Church year. For a first-use study, ask a new reader to find Easter and return to today without explaining the controls. Record the first tap and any wrong turns separately from the automated checks.

Check 320 × 568, 375 × 548 with Safari controls, 375 × 667 and 440 × 956 at their native densities. The map must keep a 2:3 aspect ratio. Before scrolling, hit-test the edges of every waypoint and the Visit control. Each waypoint must have a separate 44 × 44 point area. Check the dim sky, tree edges, road and transitions at actual size. Compare the closer views with the [full painting](JOURNEY_PAINTING.md). At larger accessibility sizes, scroll to the index below the map. Both rows of navigation should stay outside the scroll region.

After the service worker has taken control, disconnect the production server and reopen Journey from a fresh browser tab. Visit all nine scenes offline. On hardware, check the focus announcements for today and the selected stop with VoiceOver, then enable Reduce Motion and repeat.

### Training and artwork

- Open `#training`. Check movement and prayer separately, try Ideas, close a prayer with Escape, then finish it and pray again. Verify the week, Today shortcut, dated activity in Journey and the all-time totals. Undo both and verify the day disappears from empty history.
- Open a second tab with a synthetic Advent record. The family movement check and Training must stay in sync. A prayer check should leave the original backup byte-identical. Simulate a refused local write and retry inside the guide.
- Step from December 17 to 18 to see the Christmas prayer preview. A future day remains read-only. Leave a guide open when the day changes at midnight Eastern. The previous visit should close without writing the new day.
- At 320 px and 200 percent text, verify whole-word labels, day numbers and the reading order of both guides. Turn on Reduce Motion. On a wide screen, check that the mountain trail, chapel and art subjects stay clear of the controls.
- Use `--art` to open all 72 prayers and the seven movement guides. Each has to load its artwork and show the right text. Dismissing every guide must leave device storage unchanged.
- Run the Chrome walkthrough with `--offline` against a production build. Reload offline, open every day of Easter week, read and finish each prayer, then reload to confirm the seven prayer checks and zero movement checks.

### iPhone release checks

Follow [iPhone packaging](IPHONE.md). Create the ZIP from the same running production server. Set `CADENCE_SIMULATOR_ID` to the identifier of a dedicated iPhone simulator from `xcrun simctl list devices available`.

```sh
node scripts/package-iphone.mjs http://127.0.0.1:48298/
xcodebuild -project ios/Cadence.xcodeproj -scheme Cadence -configuration Release \
  -destination "platform=iOS Simulator,id=$CADENCE_SIMULATOR_ID" \
  -derivedDataPath outputs/xcode -parallel-testing-enabled NO \
  -only-testing:DaybookTests test
```

The four UI tests use native accessibility labels to complete both demos, visit all nine stops, return from another Church year, switch tabs, open and dismiss a prayer and change the displayed week. Confirm that the production ZIP, simulator build and iOS archive contain the same browser assets. A Release simulator launch and an unsigned device archive test the bundle. Before distributing, use an approved signing team and validate installation and update on a physical iPhone, including first launch offline, retained records, VoiceOver, Dynamic Type, Reduce Motion, haptics, audio and the share sheet. Confirm the liturgical text and selected calendar with an editorial reviewer.

## Earlier journal verification — 2026-10-30

This guide covers the earlier health journal at `/journal`.

63 automated checks cover data validation and decimal totals, calendar and unit conversion, encrypted backup tampering and wrong passwords, privacy endpoints, legacy migration isolation and rollback, and service-worker preparation/update/offline behavior. TypeScript and the production build pass.

Browser walkthroughs used synthetic local journals. Checked first-run setup, library portions, custom foods, delete and undo, water correction, activity logging, weight check-ins and unit changes, goals and habits, date navigation, keyboard focus in dialogs, backup download, wrong-password errors, restore consent and replacement, cross-window conflict handling, and Maple consent reset when the preview changes. No health records were sent to Maple.

Responsive checks covered 320 px and 375 px phone layouts and a 1707 px desktop. The latest production build was prepared offline, the preview server stopped, and the app reloaded to verify that local changes persist without the server.

These checks do not guarantee the absence of every bug. A physical iPhone Home Screen installation, iOS Files/share-sheet behavior, VoiceOver, and long-term storage eviction still require device-level validation.
