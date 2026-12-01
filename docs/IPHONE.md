# Open Cadence on iPhone

If Cadence is already hosted at a private HTTPS address, open that address in Safari. Tap **Share → Add to Home Screen**, then open Cadence from its icon while online so that the installed copy can prepare its offline files.

## Install the self-contained iPhone app from this Mac

Open `ios/Cadence.xcodeproj` in Xcode after creating the portable ZIP in `outputs/`. Connect your iPhone, select it as the run destination, choose your Apple development team in **Signing & Capabilities**, and press **Run**. Xcode may ask you to enable Developer Mode on the phone. The app bundles the full daybook and works offline from its first launch. Your journal stays in the app’s WebKit storage. You can move entries between this app and the Safari edition with a backup.

For the simulator, run `scripts/build-iphone-simulator.sh` and install the resulting `Cadence.app` with `xcrun simctl install booted PATH_TO_APP`. The simulator bundle runs on a Mac. Physical devices use the Xcode signing step above.

On a supported iPhone, the installed app gives a light tap for a selection and a distinct pulse for a saved check-in. The simulator shows the animation. Reduce Motion in **Settings → Accessibility → Motion** quiets the animation and turns off Cadence’s tactile cues. The browser edition provides vibration where the browser supports it.

## Open the private portable edition

The portable edition contains the app and its Advent program. You can transfer the ZIP privately to your iPhone and run it there without a hosting account.

1. Save **Cadence-iPhone.zip** in Files under **On My iPhone**. Tap the ZIP to expand it.
2. Install **WorldWideWeb Mobile** from the App Store. Choose the expanded **Cadence** folder (the folder containing `index.html`) and start the server. If iOS asks for Local Network access, you can leave it off when using only this iPhone. [WorldWideWeb Mobile](https://apps.apple.com/app/id1623006812)
3. In Safari, open `http://localhost:8080/`. If WorldWideWeb displays a different port, use that number after `localhost:`. Use this same address each time. Tap **Share → Add to Home Screen** and open the new Cadence icon while the server is running.
4. Check an item, close and reopen Cadence from its icon, and confirm the check remains. Once offline setup completes, turn off the server and reopen the app. If iOS has cleared the downloaded app files, start the server and open Cadence again.

Your checks, notes and set entries are browser data on this iPhone. Export a backup from the app before clearing website data, changing the server address, moving devices or removing Cadence. Treat the exported file as private. To update, keep the same address and serve the new release folder.

## Create the portable edition

From this repository, run the production build and start the production server. In a second terminal, run the packager with the URL that server printed.

```sh
node scripts/package-iphone.mjs http://127.0.0.1:8787
```

The output is `outputs/Cadence-iPhone.zip`. It contains compiled browser assets and rendered application shells. Server-side APIs such as historical hosted journal migration require the existing private hosted site.
