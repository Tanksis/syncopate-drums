# 17: Limbs view on the desktop

**What to build:** a third pill, Limbs, beside Written and Played on the desktop practice screen (canvas page "Ideas from Darbuka Companion", "Drum kit: Limbs view, desktop"):

- The written bar stays on its sheet; under it, one row of boxes per limb for the bar being played: ride (right hand), snare (left hand), kick (right foot), hi-hat (left foot).
- One box per step of the bar's grid, grouped by beat, with the beat number under each group.
- A hit is a filled box in the limb's colour (ride gold, snare coral, kick plum, hi-hat mint); a soft hit is an outlined box; the step being played glows.
- Rows for limbs that play nothing in the bar are hidden.
- Desktop only. The phone keeps Written and Played.

**Core:** `limbLanes(exercise, bar)` gives, per limb, the steps it plays and how hard, from the same played groove the Played view and the audio use.

**Colours:** provisional; use the palette from the `/impeccable` pass (`.scratch/next-steps.md` step 2).

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] `limbLanes`, tested (straight 8ths, triplet swing, a groove without hi-hat, ghost notes)
- [ ] Limbs pill and lanes
