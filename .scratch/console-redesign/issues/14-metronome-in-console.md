# 14: The Metronome in Console, with clicks per beat instead of subdivision pictures

**What to build:** the Metronome screen in Console on the desktop and the phone (canvas page "B. Console: the rest": Metronome, Phone metronome, Phone metronome More sheet). The 12 subdivision pictures are replaced by **clicks per beat**.

- **One layout on both:** the desktop page is the phone screen, larger, so a drummer who knows one knows the other: the beats with the bounce, then Meter, Clicks and More, then the tempo wheel, then Tap, Stop and Gap. What opens as a sheet on the phone opens as a panel on the right on the desktop. The desktop adds a line of keys under the transport (Space, ↑ ↓, T).
- **Tempo:** the tempo wheel: drag around its ring, − and + beside it, the BPM in large Geist Mono and its tempo name in the centre. Today's dial becomes this wheel.
- **Beats in the bar:** one block per beat, its fill showing its level (Accent full, Normal two-thirds, Soft a third, Off an empty dashed block). A tap cycles the level, as now. The current beat is lit.
- **The bounce:** over the blocks, a dot arcs from beat to beat and lands on each block exactly on its beat. Research on visual timing found a moving marker with a clear landing point drives timing nearly as well as sound, where flashes do poorly (Iversen et al. 2015; Hove et al. 2013), so it is the default visual. It replaces the dial.
- **Clicks within each beat:** how many clicks a beat has (1, 2, 3, 4 or 6), then one beat drawn as a line from this beat to the next, with a dot where each click falls, labelled with its counting syllable (1 e & a, 1 trip let, 1 & …). It must not look like the beat blocks: dots on a line, not blocks. The first mark is the beat itself (a small numbered square, set by the beat blocks); each other dot is tapped to cycle Soft (small), Normal (large) and Off (a dashed ring). The current click is lit while playing. A line under it names the rhythm when it matches a common one ("the shuffle", "dotted eighth and sixteenth").
- **Start from:** shortcuts drawn as tiny versions of the same line and dots (Quarters, Eighths, Triplets, Shuffle, Sixteenths, Dotted, Gallop, Sextuplets) that set the clicks.
- **More** (a sheet on the phone, a panel on the desktop): beats and beat value, sound, volume, and **Visual**: Bounce (default), Ring (today's dial), Flash (beat 1 or every beat) or Off.
- **Phone:** three things on the screen, as in Soundbrenner and Pro Metronome: the beat blocks with the bounce at the top; the tempo wheel in the middle (drag around its ring, − and + beside it, the BPM and tempo name in its centre); Stop in thumb reach, with Tap and a Gap toggle beside it. Between the beats and the wheel, three round buttons open sheets: **Meter** (shows 4/4), **Clicks** (shows the current pattern as a tiny line and dots; the sheet holds clicks per beat, the timeline and the shortcuts) and **More** (sound, volume, visual, the trainer's settings). No text or second row of controls on the main screen.
- The trainer drawn on the canvas (Gap, Ramp) is a separate spec.

Why: the 12 pictures were a list to learn, and two pairs sounded the same (eighths and the off-beat eighth, the triplet and the triplet with its first rested, since the beat block always plays the beat). Clicks per beat shows what is heard, covers every old picture, and adds rhythms the list lacked (sixteenth and dotted eighth, sextuplets). Tempo Advance and Subdivide work this way.

**Core:**
- `MetronomeSettings.subdivision` is replaced by `clicks: 1 | 2 | 3 | 4 | 6` and `clickLevels` (one level per click after the first). 6 divides `TICKS_PER_BEAT` (12); 5 doesn't, so there are no quintuplets.
- `metronomeSettingsFrom` maps a stored subdivision id to clicks and levels (eighths and the off-beat eighth both become 2 clicks with the second Soft, and so on).
- `metronomeSchedule` schedules each click at its level; `clickPatternName(clicks, levels)` gives the line's name or none.

**Blocked by:** 02

**Status:** done

- [x] `clicks`, `clickLevels`, the migration and `clickPatternName`, tested (every old id, every 4-click pattern, Off clicks scheduled silent)
- [x] Desktop page and phone screen as on the canvas; the Rhythm sheet's picture grid and `SubdivisionPicture` removed; the dial kept only as the Ring visual
- [x] The bounce, timed from the audio clock like the playhead, and the Visual setting (`visual: 'bounce' | 'ring' | 'flash' | 'off'`)
- [x] Keys and the mouse wheel over the tempo, as on the dial now
- [x] CONTEXT.md: **Subdivision** reworded as clicks per beat

Shipped in two parts: the core and the clicks controls (#198), then the layout, the bounce and the Visual setting. The Gap toggle beside Play waits for the trainer's own spec, as the ticket says.
