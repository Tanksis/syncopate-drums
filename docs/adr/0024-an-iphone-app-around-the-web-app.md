# 24. An iPhone app around the web app

Date: 2026-12-18

Status: proposed, until it has run on the owner's iPhone

The owner wants Syncopate! in the App Store. The web app already looks and plays right on their iPhone, so a second app written in Swift would double the work for little.

## Decision

[Capacitor](https://capacitorjs.com/) 8 wraps the same web app, with its files inside the app, so it works with no connection. `npm run ios` builds it into `dist-ios/` with Vite's `ios` mode and copies it into the Xcode project in `ios/`. Version 8 and not 9, as 9 needs Xcode 27 and 8 takes 26 too.

- **One codebase.** `src/app/native.ts` holds everything only the app does. The website ships none of Capacitor.
- **iPhone only**, upright and sideways, from iOS 16.4, which the styles need. An iPad can come later; taking it away again can't.
- **Export** opens the share sheet, as a web view can't download.
- **Sound** stays Web Audio. A native player comes only if the app falls short on a real phone.

## Consequences

- The app has its own storage. Exercises saved in Safari, Chrome or the Home Screen app are moved once, by Export all there and Import in the app.
- Building needs a Mac with Xcode. The web parts can still be worked on anywhere.
- A change reaches the App Store only with a new build and a review, unlike the website.
- The app's ID, `io.github.tanksis.syncopate`, can't change after the first upload to App Store Connect.
