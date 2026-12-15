# 05. Read the rhythm on one line and recognize it in the Library

**Status:** done (on `feature/darbuka-mode`, PR #223, 2026-12-15)

**Blocked by:** [03](03-rhythms-and-schedule.md)

Follow the [spec](../spec.md) on the white sheet, in Stand view, and on the Browser’s rows and phone cards. The prototype's `DarbukaScore.tsx` (`536a59a`) shows the approved look.

## RED

- [x] Write a failing Vitest case for the public notation and pattern strip outputs. For Malfuf the attacks fall at ticks 0, 9 and 18 in a 24-tick bar. Their lengths are 9, 9 and 6 ticks. Check one D, T and T caption in that order and three matching marks, even when the middle note needs a tie.

## Scope and acceptance

- [x] Render one percussion line with the exercise’s meter, bar numbers and legible rhythm durations, rests, beams, dots and ties. Put uppercase D, T or K beneath each attack, including Ka in a saved exercise. Omit hand captions. Switching lead leaves the printed rhythm unchanged.
- [x] Test a silent bar, a dense sixteenth bar and a stroke spanning a beat. Match the schedule’s note identities to the playing notes. No extra captions or flashes on continuations. Show position and page turns during the response without lighting a stroke.
- [x] Draw one strip mark per attack over the first four bars at most. Preserve start and held width, make D taller and follow the Console stroke colours. Indicate the open exercise separately. Keep kit strips snare-only.
- [x] Check desktop, portrait phone and landscape Stand view in both modes, in a real browser (Vitest has no DOM here). Fit captions clear of the staff, bar ruler, beat count and turn labels. Keep the sounding bar still during page turns. Use existing sheet tokens, and provide readable stroke names without relying on colour.
- [x] Leave kit engraving, Written, Played and Limbs unchanged. Browser navigation and the editor follow in 06 and 07.

## Comments

For 06: `NotationView`, `StandView`, `BarRuler` and `BeatCount` draw a darbuka exercise as soon as the store can open one, and the Written, Played and Limbs switch hides itself. `ExerciseCard` and `PatternStripView` take either instrument. The desktop rows in `Browser.tsx` have no strip yet.

Where the ticket was silent:
- A hold is tied at every beat, as in the prototype. Rests break beams, as on the kit.
- A 4/4 bar is at least as wide as a kit bar with triplets, or its beamed strokes crowd together.
- The open strip keeps its stroke colours. It has a thick blue line under it and the card's colour behind it, as the Dum is too faint on the selected colour.
- A card's strip comes after its name for screen readers, and looks the same.

At 80 px wide, a bar of sixteenths in a four-bar strip runs together. At the card's 140 px it doesn't.

Not tested: a real phone or screen reader. The playhead was measured with the strokes silenced, so 06 checks it with the sound.
