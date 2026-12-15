# 16: Pattern strips in the library

**What to build:** every exercise shows its rhythm as a small strip, after Darbuka Companion's rhythm cards (canvas page "Ideas from Darbuka Companion"):

- One mark per struck snare note on its grid position, wider where the note is held; a thin line under each bar. Kicks are left out on the drum kit so the strip stays readable.
- Darbuka: dums tall, teks and kas short, each in its stroke colour (dum deep blue `#4074b8` / `#06285c`, tek mid blue `#6e97cf` / `#164182`, ka ice blue `#c9ddf7` / `#5577ab`, dark / light; see the spec's Stroke colours). Height carries the stroke as well as lightness: dums tall and deepest, kas short and palest.
- Desktop browser: a strip about 84 × 16 px at the right of each exercise row, in the selection blue (`#58a6ff` / `#1f6feb`) on the open one.
- Phone library: cards in two columns, each with a strip about 140 × 26 px, the name, and the time signature and best clean tempo; filters along the top: Book, Recent, Time sig, Instrument.
- Long exercises show their first four bars.

**Core:** `patternStrip(exercise, maxBars)` gives the marks (bar, start, length, kind) so both sizes draw from one source.

**Colours:** from the revised, one-blue `/impeccable` colour pass of 14 December (`.scratch/next-steps.md` step 2), approved by the user on 2026-12-14 on the canvas. Drum kit strips are one colour (the muted text colour, the selection blue on the open exercise); darbuka strips use the stroke blues.

**Blocked by:** 03, 12

**Status:** done

- [x] `patternStrip`, tested (holds, triplet beats, 6/8, more than four bars; there is no darbuka in the app, so no darbuka bar)
- [x] Desktop browser rows
- [x] Phone library cards and filters

Shipped in two parts: the core and the desktop rows (#202), then the phone cards and filters. There is no darbuka in the app, so the Instrument filter and the darbuka colours wait until there is.
