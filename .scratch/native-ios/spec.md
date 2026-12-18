# A native iPhone app

**Status:** proposed, waiting for the owner

The research behind this: [`docs/research/native-ios-app.md`](../../docs/research/native-ios-app.md).

## Why

The owner, on 18 December 2026:

> I just feel like id use it a lot more if it didnt have the "web app" feel to it

## The idea

Every screen, sound and gesture in Swift, with no web view. The music logic stays the TypeScript the website uses, running inside the app, so a fix to a sticking rule reaches both.

```
SwiftUI screens ── Swift app state ── JSON files on the phone
                        │
                   music logic (src/core, in JavaScriptCore)
                   │                          │
     what to draw (VexFlow layout)     what sounds when
                   │                          │
        Swift draws it (Core Graphics)   Swift plays it (AVAudioEngine)
```

The website stays, and stays the desktop app.

## Phases

Each ends with something to try on the iPhone. Nothing after phase 1 starts until phase 1 feels right.

1. **One screen, to decide.** Practice, upright, with a few built-in exercises: real notation, Play, tempo, the click, haptics. The questions it answers:
   - Does it feel like an app you'd open more?
   - Is the notation as good as the website's, side by side?
   - Does an edit and its redraw feel instant on the phone, in a 16-bar exercise too, and is the click steady when recorded for five minutes?
2. **Practice, whole.** Loop, presets, groove, swing, count-in, call and response, clean runs, the darbuka, Stand view sideways, sound with the phone locked.
3. **Home.** The library, folders, search, Rudiments, Examples and Rhythms, Select, Import and Export, saving on the phone. From here it can replace the website for practice.
4. **The editor.** The beat grid, note options, bars, undo, and the darbuka's steps. Last of the big ones, as it has the most gestures.
5. **The Metronome, Settings and Help.**
6. **The App Store.** TestFlight first, then the page, screenshots and review.

Later, if wanted: lock screen controls, a widget, Apple Watch, iCloud sync, the logic ported to Swift.

## What it costs

- **Two sets of screens.** A new feature is designed once and built twice. The logic is still written once.
- **It needs the Mac.** Claude Code has to run there to build, see errors and try things in the simulator.
- **Some looks change.** Native tabs, sheets and menus follow iOS, so they won't match the website's phone screens exactly. That's the point, but each is shown first.

## Must not be lost

- The notation never moves when something is switched on or off.
- Notation room before big controls, and the phone sparser than the desktop.
- 44 pt touch targets, light and dark.
- No word Done; no position read-out on Practice.

## For the owner to decide

- What feels most like a web app today
- The iPhone's model and iOS version, which set the oldest iOS to support
- Whether Android matters in the next year, as that would favour React Native
- What becomes of the wrapper, [draft PR #258](https://github.com/Tanksis/syncopate-drums/pull/258): keep it as a fallback until phase 1 is judged, then close it
