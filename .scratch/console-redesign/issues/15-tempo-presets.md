# 15: Tempo presets on every exercise

**What to build:** three one-tap tempos on every exercise, after Darbuka Companion's Slow / Normal / Fast (canvas page "Ideas from Darbuka Companion"):

- **Slow:** 80% of Normal, rounded to a whole BPM.
- **Normal:** the exercise's own tempo, as now.
- **Goal:** the exercise's best clean run plus 4 BPM; Normal plus 4 until there is a clean run.

The preset in use is lit; a tempo set any other way (− +, Tap, the keys) lights none. Desktop: a Tempo row under the sheet, beside the clean runs, and a Tempo presets section in the inspector. Phone: three pills under the transport; a long press on one sets the tempo by dragging. The rule for Slow and Goal is fixed for now.

**Core:** `tempoPresets(exercise)` gives `{slow, normal, goal}` from the exercise's tempo and its clean runs.

**Blocked by:** 05, 10

**Status:** done

- [x] `tempoPresets`, tested (no clean runs, a clean run below Normal, one above, rounding)
- [x] Desktop Tempo row and inspector section
- [x] Phone pills

Decided while building (2026-12-14): Normal is stored apart from the tempo (`practice.normalBpm`, optional: missing means the tempo itself). The first move off it keeps it, so − + leave it, and Slow and Goal keep counting from it. A long press on a phone pill then a drag sets the tempo itself, from that preset.
