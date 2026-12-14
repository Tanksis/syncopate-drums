# 13: Stand view

**What to build:** on a phone in landscape, while an exercise plays on Practice, **Page**: the screen shows two bars at a time, large, for reading from the kit.

- Across the top: Stop, the transport display (position and tempo), the exercise's name and which bars show, and four beat squares with the current beat lit.
- The sheet fills the rest. The staff is about three times the portrait size; sticking letters about 24 px.
- Half-page turns from `standPages`: while bar 2 plays, bar 1's slot becomes bar 3. One- and two-bar exercises fill the width and never turn. Write `standPages` so the desktop sheet (ticket 04) can use the same rule for lines of bars; if 04 lands first, it adds the function and this ticket reuses it.
- An optional flash on beat 1 (a band across the top), on by default, switched in Appearance (`standFlash`).
- Stopping, or turning the phone upright, goes back to the portrait screen. The screen stays awake (as now).

**Blocked by:** 12

**Status:** ready-for-agent

- [ ] `standPages` in the core, tested
- [ ] Stand view at 844 × 390 and 740 × 360
- [ ] `standFlash` device setting
- [ ] CONTEXT.md: **Stand view**
