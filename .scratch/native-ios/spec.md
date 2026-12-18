# A native iPhone app

**Status:** proposed, 18 December 2026. The owner asked for it to be written up. Work starts when they set up the Mac (ticket 01).

The research behind this: [`docs/research/native-ios-app.md`](../../docs/research/native-ios-app.md).

## Why

The owner, on 18 December 2026:

> I just feel like id use it a lot more if it didnt have the "web app" feel to it

## Start here

For a new session on the Mac. The app can't be built anywhere else.

1. The owner installs Xcode 26 or later, Node 22 or later, and Claude Code, then clones this repo. A free Apple ID is enough until phase 6; an app installed with one stops opening after about a week and has to be run again from Xcode.
2. Read this file, the [research](../../docs/research/native-ios-app.md), `CLAUDE.md`, `CONTEXT.md` and the [phone's look](../phone-look/spec.md).
3. Ask the owner the questions [at the end](#for-the-owner-to-decide) that are still open.
4. Work through phase 1's tickets in order: [01](issues/01-empty-app.md), [02](issues/02-music-logic.md), [03](issues/03-notation.md), [04](issues/04-sound.md), [05](issues/05-practice-screen.md), [06](issues/06-decide.md). 03 and 04 don't depend on each other.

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
| Storage | A JSON file for each exercise, in the shape Export writes | The core already checks and migrates it |
| Where | `ios/` for the app, `src/native/` for the script's entry | The wrapper's branch uses `ios/` too, so only one of them is merged |

The script is built from this repo when the app is built, so the app and the website can't drift apart.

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

If phase 1 doesn't feel better than the website, stop there. Only phase 1's work is lost: the website is untouched, and the wrapper is still there.

## Risks

| Risk | How we find out | If it goes wrong |
|---|---|---|
| Long exercises are slow, as Apple's engine runs scripts slower inside an app | Ticket 02 times 16 bars on the phone, ticket 03 adds VexFlow | Work out only the bars that changed, off the main thread, then port the slow functions to Swift |
| The notation comes out different | Ticket 03 compares it with the website's, side by side | Correct the glyph widths. The last resort is our own engraver in Swift. |
| The click isn't steady | Ticket 04 records five minutes and measures it | Mix the sound ourselves in an `AVAudioSourceNode` |
| It still feels wrong | Ticket 06 | Stop, and keep the website |

## What it costs

- **Two sets of screens.** A new feature is designed once and built twice. The logic is still written once.
- **It needs the Mac.** Claude Code has to run there to build, see errors and try things in the simulator.
- **Some looks change.** Native tabs, sheets and menus follow iOS, so they won't match the website's phone screens exactly. That's the point, but each is shown first.

## Must not be lost

- The notation never moves when something is switched on or off.
- Notation room before big controls, and the phone sparser than the desktop.
- 44 pt touch targets, light and dark.
- No word Done; no position read-out on Practice.

## How we work

- One branch and one PR for each ticket. Merge it by squash once CI passes, then mark the ticket done. No version tags before the public launch.
- Commits and PRs carry no AI attribution.
- Show a picture before building a screen that hasn't been drawn. For anything that moves, let the owner try it, as a picture doesn't show how it feels.
- "Practice", never "Practise", the verb too.
- Until the owner has approved phase 1, the app's code stays on its branch.

## For the owner to decide

- What feels most like a web app today
- The iPhone's model and iOS version, which set the oldest iOS to support
- Whether Android matters in the next year, as that would favour React Native
- What becomes of the wrapper, [draft PR #258](https://github.com/Tanksis/syncopate-drums/pull/258): keep it as a fallback until phase 1 is judged, then close it
