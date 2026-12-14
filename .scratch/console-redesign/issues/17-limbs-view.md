# 17: Limbs view on the desktop

**What to build:** a third pill, Limbs, beside Written and Played on the desktop practice screen (canvas page "Ideas from Darbuka Companion", "Drum kit: Limbs view, desktop"):

- The written bar stays on its sheet; under it, one row of boxes per limb for the bar being played: ride (right hand), snare (left hand), kick (right foot), hi-hat (left foot).
- One box per step of the bar's grid, grouped by beat, with the beat number under each group.
- A hit is a filled box in the limb's colour (dark / light: ride verdigris `#5cc6b9` / `#007974`, snare cobalt `#6d8af3` / `#2e49b2`, kick red `#ed5350` / `#900f21`, hi-hat lime `#c3f260` / `#6e7e01`); a soft hit is an outlined box in the same colour; the step being played glows in rose (`#f85da5` / `#b8196f`), the selection and playhead colour.
- Rows for limbs that play nothing in the bar are hidden.
- Desktop only. The phone keeps Written and Played.

**Core:** `limbLanes(exercise, bar)` gives, per limb, the steps it plays and how hard, from the same played groove the Played view and the audio use.

**Colours:** from the `/impeccable` colour pass of 14 December (`.scratch/next-steps.md` step 2), awaiting the user's approval on the canvas.

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] `limbLanes`, tested (straight 8ths, triplet swing, a groove without hi-hat, ghost notes)
- [ ] Limbs pill and lanes
