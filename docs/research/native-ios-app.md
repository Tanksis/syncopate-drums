# A native iPhone app: what it takes

Researched: 2026-12-18. Scope: how Syncopate! could become a fully native iPhone app, with no web view, and how apps that started on the web got there. The plan built on this is [`.scratch/native-ios/spec.md`](../../.scratch/native-ios/spec.md).

## TL;DR

- **Build the screens, sound and storage in Swift, and keep the music logic in TypeScript.** It runs in JavaScriptCore, the JavaScript engine built into iOS, with no web view. Everything the drummer sees and touches is native.
- **No hard part has to be rewritten first.** Our core ran without a browser or a JIT, inside a frame for short exercises. Long ones may need care. VexFlow laid out a bar with no browser too, and gave back plain lines, rectangles and glyphs that Swift can draw.
- **Notion took the same road:** wrapper first, then native one screen at a time, starting with the one where speed showed most, with the hardest part left for last.

## How web-first apps do it

| App | What it does | Source |
|---|---|---|
| **Notion** | 2017: a Cordova wrapper round the mobile site. Then React Native, still around one web view. From 2019, native Swift and Kotlin, one tab at a time, Home first, because start-up was slow. By December 2024 most of it was native, all but the editor. In June 2026 Apple said Notion is moving its interface to SwiftUI. | [Pragmatic Engineer](https://newsletter.pragmaticengineer.com/p/notion-going-native-on-ios-and-android), [a summary of that episode](https://bulletpointpodcast.com/thepragmaticengineer/how-notion-builds-their-i-os-and-android-apps/), [MacRumors](https://www.macrumors.com/2026/06/12/notion-is-migrating-to-swiftui/) |
| **Linear** | Separate native Swift and Kotlin apps beside its web app | [Linear](https://linear.app/mobile) |
| **Lucid** | Shares TypeScript logic with its native apps through JavaScriptCore | [Lucid](https://lucid.co/techblog/2018/02/14/javascriptcore-the-holy-grail-of-cross-platform) (2018) |

Notion's mobile team was 11 engineers across both systems, by that summary. Two lessons carry over: go screen by screen, and don't start with the hardest part. One doesn't: Notion's editor is tied to the web page, so it needs a web view. Ours isn't. The rules of our editor are plain functions in `src/core/`, apart from the screen.

## Why a web app feels like one

Judgement, not measurement: the tabs, sheets, menus, switches and text fields only imitate iOS; scrolling and back swipes are close but not the same; there are no haptics; text and buttons can react to a long press as a page does; and it starts by loading a page. A wrapper removes the browser's bars and nothing else on that list, so it would feel about like the Home Screen app does now.

SwiftUI's standard tab bar, sheets and menus bring the system's look and motion with them, and [pick up new designs such as Liquid Glass by themselves](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass).

## Our code

About 21,400 lines without tests.

| Part | Lines | In a native app |
|---|---|---|
| `src/core/`: the model, spelling, sticking, editor rules, timing, import and export | 6,494 (1,196 tests) | Kept as it is, in JavaScriptCore |
| `src/features/notation/`: drawing | 1,655 | Layout kept, drawing in Swift |
| `src/features/playback/`: engine and transport | 2,063 | Engine in Swift; `schedule()` in the core still says what sounds when |
| Screens, components, store | about 11,200 | Rewritten in SwiftUI, phone layout only, so less than this |

## The hard parts

### Music logic

**Keep the TypeScript.** Measured on 2026-12-18 on a Windows PC, in Node with `--jitless`, as [apps can't use the JIT in JavaScriptCore](https://dev.to/alastaircoote/to-jsc-or-not-to-jsc-running-javascript-on-ios-in-2020-44ba):

| Median, ms | 2 bars | 16 bars |
|---|---|---|
| One edit | 0.4 | 3.0 |
| What to draw (`staffParts` and `sticking`) | 0.4 | 4.8 |
| Schedule the next 100 ms of sound | 0.03 | 0.12 |

A frame is 16.7 ms at 60 Hz and 8.3 ms at 120 Hz. This is V8 on a PC, not Apple's engine on an iPhone. In the 2020 benchmark linked above, Apple's engine without a JIT was about half as fast as Node without one. By that measure an edit and its redraw take about 2 ms in 2 bars, but about 16 ms in 16, a whole frame, before VexFlow's layout. So phase 1 measures it on the phone with a long exercise. If it's too slow, work out only the bars that changed, off the main thread, or port those few functions to Swift. The core uses nothing from a browser but `localeCompare`.

The alternative is porting it to Swift: 6,500 lines and 1,196 tests, then every rule changed twice for good. It can still be done later, a module at a time, with the TypeScript as the check.

### Notation

| Option | For | Against |
|---|---|---|
| **VexFlow for layout, Swift for drawing** | The same notation as the website. Its [`RenderContext`](https://github.com/vexflow/vexflow) is made to be replaced. | `staff.ts` uses the page's SVG in about 30 places, which have to move behind that layer. Swift must give VexFlow the font's real widths. |
| Our own engraver in Swift, with [Bravura](https://github.com/steinbergmedia/bravura) (OFL-1.1) | No JavaScript in the drawing; full control | The largest job here: beams, tuplets, grace notes and spacing |
| [swift-sheet-music](https://github.com/jiyimeta/swift-sheet-music) (MIT) | Already Swift, with a SwiftUI view | Created in May 2026, 17 stars, read-only, and built round MuseScore files |
| [Verovio](https://github.com/rism-digital/verovio) | Mature | LGPL-3.0, which our licence rule doesn't allow; works from MEI files |

**Take the first.** Tried on 2026-12-18: VexFlow 5 in an empty JavaScript context, with a recorder in place of the screen, laid out a percussion bar with a beam, a triplet, a grace note and a rest. It gave 218 operations, all lines, filled rectangles, glyphs and groups. It needed a stand-in for `structuredClone` and for the canvas it measures text on. The widths were made up, so positions are still to be proved.

### Sound

`AVAudioEngine` with the same samples. The core's `schedule()` already returns timed events for a short window; Swift plays each at its exact time. Apple's [sequencer sample](https://developer.apple.com/documentation/avfaudio/building-an-audio-sequencer-to-arrange-and-play-clips) works this way, rescheduling by hand because the built-in loop drifts.

With the [playback category](https://developer.apple.com/documentation/avfoundation/configuring-your-app-for-media-playback) sound ignores the silent switch, and with the background audio mode it carries on when the phone is locked.

### Storage

Exercises stay JSON in the shape the core already reads, migrates and checks, as files on the phone. Moving over is Export all on the website and Import in the app. iCloud sync could come later.

## Other ways considered

- **The Capacitor wrapper** ([draft PR #258](https://github.com/Tanksis/syncopate-drums/pull/258)): nearly done, but it can't fix the feel.
- **React Native:** native controls and our TypeScript directly, and it can be worked on from Windows. The notation and sound would still need native code, and it puts a layer between the app and iOS that Notion tried and left. The second choice, if Android matters soon.
- **A native shell with the web notation inside (Notion's way):** quicker to start, but the web view would sit in the middle of the two screens used most.

## Rules and tools

- Apps must be built with [Xcode 26 or later](https://developer.apple.com/news/upcoming-requirements/).
- Guideline 4.2 asks for more than ["a repackaged website"](https://developer.apple.com/app-store/review/guidelines/#minimum-functionality). A native app has much less to fear from it than a wrapper.
- Swift and Xcode need the Mac. GitHub's standard runners are [free for public repositories](https://docs.github.com/en/billing/concepts/product-billing/github-actions), so CI can build the app.

## Not known yet

- The timings on a real iPhone, above all for long exercises, and how long VexFlow's layout takes there
- How close the notation comes with Bravura's real widths
- Whether native sound is noticeably tighter than Web Audio on the owner's phone
