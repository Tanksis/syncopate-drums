# 03. Play four built-in rhythms on the practice clock

**Status:** ready-for-agent

**Blocked by:** [02](02-exercise-and-transfer.md)

Open a read-only rhythm and follow its strokes, count-in and turns on the same clock as a saved exercise. See the [spec](../spec.md) and [ADR 0008](../../../docs/adr/0008-examples-are-built-in-and-read-only.md).

## RED

- [ ] At 120 BPM with count-in off, schedule one bar of Malfuf from the public rhythm list. Assert D at 0 s, T at 0.375 and 0.750 s, with the next D at 1 s. With Call and response on, the next D is at 2 s. The position advances through the silent bar with no struck note highlighted.

## Scope and acceptance

- [ ] Supply these teaching versions under `rhythm:maqsum`, `rhythm:baladi`, `rhythm:saidi` and `rhythm:malfuf`, each with a Normal of 90 BPM, a right lead and the practice tip in the prototype's `desk.tsx` (`536a59a`). In fixtures only, a dot rests for one sixteenth and a hyphen extends the preceding stroke by one. Reject malformed fixtures.

  | Rhythm | Meter | Bar |
  | --- | --- | --- |
  | Maqsum | 4/4 | `D-T-..T-D-..T-..` |
  | Baladi | 4/4 | `D-D-..T-D-..T-..` |
  | Saidi | 4/4 | `D-T-..D-D-..T-..` |
  | Malfuf | 2/4 | `D--T--T-` |

- [ ] Count rhythms as built-in exercises everywhere that asks (`isBuiltIn`, `builtInExercises`), so they are never saved and an import never stores one.
- [ ] Test each attack, rest and hold against the table. Add a saved D/T/K example. With right lead its hands read R/R/L, with left lead L/L/R. Changing lead preserves strokes, durations, note identities, timing and sound.
- [ ] Emit one Line event per attack with its own sound and note ID. K means Ka. Keep holds and rests silent. Exercise the same schedule, timeline and playhead as kit, without groove events or swing.
- [ ] Verify a two-bar subrange, a tempo change, one count-in per start, pause/resume in either turn and a fresh call on restart. A series of short windows agrees with one long window. Response beats advance silently and editing omits responses.
- [ ] Reject changes to the built-in name and music, including via keyboard commands. Allow temporary practice and lead changes. Preserve kit, rudiment and metronome tests. Audio files belong to 04 and browsing to 06.
