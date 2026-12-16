# 07: Desktop tempo, sidebar names and the instrument switch

**What to build:** On the desktop, the tempo can be changed with the settings closed, each sidebar has one name open and collapsed, and the instrument switch sits at the bottom left, where it isn't taken for the Practice | Metronome tabs. The phone stays as it is.

**Status:** done (merged in PR #224, 2026-12-16)

- [x] TEMPO in the header's transport display has − and + (1 BPM, repeating while held) and a number to click and type into. Enter applies it, Escape puts the old tempo back
- [x] The left sidebar is Collections and the right one Settings, open and collapsed
- [x] Drum kit | Darbuka is pinned to the foot of the left sidebar, in the neutral look of the other boxed options
- [x] Changing the tempo moves neither the header nor the notation
- [x] The phone's Practice and Exercises screens look the same as before
- [x] Checked in the browser with real mouse clicks and keys, from 640 to 1440 px wide

## Comments

The owner chose from mockups on 2026-12-16 and kept the phone as it was, as a tempo there made the screen too busy.

Under 960 px the header has no room for − and +, so only the number to type into shows. The header shows whole BPMs, without the ".00". On the Metronome the right sidebar is still headed Metronome settings.
