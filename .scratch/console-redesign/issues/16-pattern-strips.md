# 16: Pattern strips in the library

**What to build:** every exercise shows its rhythm as a small strip, after Darbuka Companion's rhythm cards (canvas page "Ideas from Darbuka Companion"):

- One mark per struck snare note on its grid position, wider where the note is held; a thin line under each bar. Kicks are left out on the drum kit so the strip stays readable.
- Darbuka: dums tall, teks and kas short, each in its stroke colour (dum red `#ed5350` / `#900f21`, tek cobalt `#6d8af3` / `#2e49b2`, ka lime `#c3f260` / `#6e7e01`, dark / light; see the spec's Stroke colours).
- Desktop browser: a strip about 84 × 16 px at the right of each exercise row, in the selection colour (rose `#f85da5` / `#b8196f`) on the open one.
- Phone library: cards in two columns, each with a strip about 140 × 26 px, the name, and the time signature and best clean tempo; filters along the top: Book, Recent, Time sig, Instrument.
- Long exercises show their first four bars.

**Core:** `patternStrip(exercise, maxBars)` gives the marks (bar, start, length, kind) so both sizes draw from one source.

**Colours:** from the `/impeccable` colour pass of 14 December (`.scratch/next-steps.md` step 2), awaiting the user's approval on the canvas. Drum kit strips are one colour (the muted text colour, rose on the open exercise); darbuka strips use the stroke colours.

**Blocked by:** 03, 12

**Status:** ready-for-agent

- [ ] `patternStrip`, tested (holds, triplet beats, a darbuka bar, more than four bars)
- [ ] Desktop browser rows
- [ ] Phone library cards and filters
