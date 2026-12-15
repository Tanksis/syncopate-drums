# 17: Limbs view on the desktop

**What to build:** a third pill, Limbs, beside Written and Played on the desktop practice screen (canvas page "Ideas from Darbuka Companion", "Drum kit: Limbs view, desktop"):

- The written bar stays on its sheet; under it, one row of boxes per limb for the bar being played: ride (right hand), snare (left hand), kick (right foot), hi-hat (left foot).
- One box per step of the bar's grid, grouped by beat, with the beat number under each group.
- A hit is a filled box in the limb's colour (dark / light: ride light blue `#9bbae3` / `#325b9c`, snare mid blue `#6e97cf` / `#164182`, kick deep blue `#4074b8` / `#06285c`, hi-hat ice blue `#c9ddf7` / `#5577ab`; one hue, deeper for the lower drum); a soft hit is an outlined box in the same colour; the step being played is ringed in the selection blue (`#58a6ff` / `#1f6feb`), never filled with it. Each limb keeps its own labelled row, which is what tells ride and hi-hat apart at a glance, not colour alone.
- Rows for limbs that play nothing in the bar are hidden.
- Desktop only. The phone keeps Written and Played.

**Core:** `limbLanes(exercise, bar)` gives, per limb, the steps it plays and how hard, from the same played groove the Played view and the audio use.

**Colours:** from the revised, one-blue `/impeccable` colour pass of 14 December (`.scratch/next-steps.md` step 2), approved by the user on 2026-12-14 on the canvas.

**Blocked by:** 04

**Status:** done

- [x] `limbLanes`, tested (straight 8ths, triplet swing, a groove without hi-hat, ghost notes)
- [x] Limbs pill and lanes

## Comments

Redrawn on 2026-12-15, as the user found it very hard to read: the boxes were in a panel of their own, away from the notes, and every empty step had a box as heavy as a soft hit's. Of the mockups, the user picked the limbs under the notes, on every line of music, and asked for the cleaner of two looks: a thin playhead line, small marks and no rules along the rows. The panel and its boxes described above are gone; `CONTEXT.md` describes the view as it is now.
