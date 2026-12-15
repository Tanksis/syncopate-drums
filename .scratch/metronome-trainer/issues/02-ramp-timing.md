# 02. Ramp timing and the heard tempo

**Status:** done (PR #216, 2026-12-15)

**Blocked by:** [01](01-gap.md)

Make tempo changes land on downbeats even when the scheduling window straddles the change. See [the worked timing check](../spec.md#worked-timing-check). This ticket adds the timing and storage behavior behind a default-off switch. Ticket 03 exposes it.

- [x] Validate and remember Ramp settings independently of Gap. Keep the saved BPM separate from the current run. Cover legacy devices, invalid values and both tempo limits.
- [x] Schedule each full interval at one BPM, then step toward the target. Hold at the target, including a partial last step. A target below the starting BPM never slows playback.
- [x] Follow [Gap and Ramp together](../spec.md#gap-and-ramp-together). Count silent bars, hold a due increase until the next On phase and restart the interval there. Test a gap longer than several intervals: the return is one Add faster. Preserve Gap phase on a Ramp edit and preserve Ramp progress on a Gap edit. Cover both switches off, each alone and both on.
- [x] Carry the scheduled BPM and phase to the heard timeline. Test a beat with multiple clicks, a window that ends on the transition, a window that crosses it and a restart. Compare event positions, levels, times and the next cursor against one uninterrupted schedule.
- [x] Test live edits, including manual tempo overriding a pending increase, a meter change, repeated edits before a boundary, and Stop during silence. The next Play starts at the saved BPM.
- [x] Keep the pure core independently typechecked. Run the full Vitest suite with the existing exercise scheduler unchanged.

## Comments

2026-12-15. All 1,366 tests passed with the Gap timing tests present. The independent core and app type checks passed. Covered the 120 → 130 → 135 example and exact lookahead boundaries, including a split just after the first increase. In simulated Chromium, checked the audio-clock playhead across silent bars, a held tempo, an unchanged manual input, manual override back to the saved start, Stop in silence, restart and reload. The controls and by-ear checks belong to ticket 03.
