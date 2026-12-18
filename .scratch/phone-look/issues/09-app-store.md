# 09: An app for the App Store

**What to build:** Wrap the web app as an iPhone app (Capacitor is the likely tool), with native sound where the web’s isn’t good enough.

**Status:** ready-for-human (built on `feature/09-iphone-app`; it needs a first run on the owner’s Mac and iPhone)

**Depends on:** 01, 08

- [x] The owner’s findings on a real iPhone (ticket 01): “It plays.” (18 December 2026), so the sound stays Web Audio for now
- [x] A Mac: the owner has a MacBook
- [ ] An Apple developer account: the owner can set one up
- [x] Where the exercises live: in the app’s own storage, moved over once with Export all and Import ([ADR 0024](../../../docs/adr/0024-an-iphone-app-around-the-web-app.md))
- [ ] It runs on the owner’s iPhone from Xcode
- [ ] On the iPhone: sound with the silent switch on, and after locking and reopening; the screen staying awake while it plays; Export and Import; the status bar in light and dark; sideways
- [ ] TestFlight, then the App Store page: name, screenshots, privacy answers, a support page
