# A native iPhone app

**Status:** parked, 18 December 2026. The owner wants two other things first: a desktop app that isn't a browser page, "similar to Discord", and the same grooves and history in every app. Not approved to build yet.

The second changes this plan: decide how exercises and history are shared before building the app's storage (phase 3).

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

## How it's built

| Part | Choice | Why |
|---|---|---|
| Screens | SwiftUI, with the system's own tab bar, sheets, menus and swipes | They are what makes it feel like an iPhone app |
| Music logic | `src/core` as one script in JavaScriptCore, JSON in and JSON out | One set of rules, with the tests we have |
| Notation | VexFlow's layout, drawn with Core Graphics in Bravura | The same notation as the website |
| Sound | `AVAudioEngine`, with the events `schedule()` gives and the same samples | Exact timing, and it can play with the phone locked |
| Storage | Exercises as JSON, in the shape Export writes | The core already checks and migrates it |
| Where | `ios/` for the app, `src/native/` for the script's entry | The wrapper's branch uses `ios/` too, so only one of them is merged |

The script is built from this repo along with the app, so the app and the website share one version of the rules.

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

## Phase 1, step by step

These become tickets when the work starts. Steps 3 and 4 don't depend on each other.

1. **An empty app on the phone.** The owner sets up the Mac with Xcode 26 or later, Node and Claude Code. Then a SwiftUI project with three native tabs, running on their iPhone, and CI that builds it.
2. **The music logic inside it.** The same examples give the same answers in Vitest and in the app. Time an edit, what to draw, and scheduling on the phone, with 2, 4 and 16 bars.
3. **The notation.** Move what `staff.ts` needs from the page behind a drawing layer, with the website's notation unchanged pixel by pixel. Swift draws what that layer records, using the fonts' real widths. Compare it with the website side by side, and time edit to redraw.
4. **The sound.** The website's samples and levels. Record five minutes at 200 BPM: no click more than 1 ms out, and no drift. Calls, alarms and unplugged headphones stop it cleanly.
5. **The Practice screen.** A picture first, for the owner to approve. Then Play, tempo, Click, a list of exercises, haptics, large text and VoiceOver.
6. **Decide.** The owner uses it for a few days: go on, change something, or stop.

If it doesn't feel better than the website, stop there. The website is untouched and the wrapper is still there.

## Risks

| Risk | How we find out | If it goes wrong |
|---|---|---|
| Long exercises are slow, as Apple's engine runs scripts slower inside an app | Steps 2 and 3 time 16 bars on the phone | Work out only the bars that changed, off the main thread, then port the slow functions to Swift |
| The notation comes out different | Step 3 | Correct the glyph widths. The last resort is our own engraver in Swift. |
| The click isn't steady | Step 4 | Mix the sound ourselves in an `AVAudioSourceNode` |
| It still feels wrong | Step 6 | Stop, and keep the website |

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
