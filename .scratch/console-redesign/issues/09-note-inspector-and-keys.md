# 09: The note inspector, and keys for the selected note

**What to build:** while editing, the inspector's top shows the **selected note** ("Snare · bar 2, beat 2 &") and its fields, then the bar's section; the practice sections fold under them.

- **Note:** Hand (Auto (L) | R | L, where Auto shows the computed hand), Dynamic (Normal | Accent | Ghost), Grace (None | Flam | Drag), Roll (None | Double | Buzz), Hold (− value +). Fields that don't apply (a kick) are hidden.
- **Bar:** each beat's grid, Tie over the barline (on the bar's first beat), and Duplicate, Copy, Paste over, Delete.
- Keys with a note selected: A accent, G ghost, F flam, D drag, O double, Z buzz (each toggles), H cycles the hand (Auto, then the other hand, then back), Delete or Backspace removes the note (a held note goes whole, its hold with it: decided 2026-12-14; the Hold field or a drag shortens a hold), the arrow keys move the selection. The keyboard help lists them. L stays "loop these bars", as now, so it isn't a hand key.

**Blocked by:** 05, 08

**Status:** ready-for-agent

- [ ] Note and Bar sections
- [ ] Keys, and the keyboard help
- [ ] With nothing selected, the inspector says "Click a hit to select it"
