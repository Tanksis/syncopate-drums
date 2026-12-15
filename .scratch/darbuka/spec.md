# Darbuka mode

**Status:** ready-for-agent for tickets 01–08, ready-for-human for 09

15 December 2026 · First release · [Editor comparison](prototype.md) · [Recordings](samples.md)

A drummer opens Maqsum, hears how the spaces fall, adds a Ka to a copy and plays it back from memory. Opening a drum kit exercise returns them to their kit setup. The instrument belongs to the exercise.

## Try the first lesson

1. Open **Darbuka → Rhythms → Maqsum**. At 90 BPM listen to the five strokes. Count the empty first half of beat 2.
2. Choose **Copy to Library** and edit the copy. Select **Ka** and tap the start of beat 2. Choose **Hold** and tap the next sixteenth. The new Ka lasts an eighth. The Tek on the & stays put.
3. Choose **Done**, turn on **Call and response** and play. Hear one bar, then answer over one silent bar. The next call begins on the next downbeat.
4. Return to Rhythms. Maqsum is unchanged. Reopen the copy after switching instruments and after a reload. The added Ka, tempo and loop should still be there.

The [local prototype](http://localhost:5390/syncopate-drums/) opens directly on the editable copy for step 2. It keeps one-bar exercises in memory. Saving and reloading in step 4 belong to production.

## What to play

Use these [basic sounds](https://darbuka.org/study/technique/darbuka-sounds-doum-tek-ka/). A player can mirror the hands, keeping the same letters, strokes and sound. Show the hand assignments beside the three audition controls in the Inspector and phone Settings. The sheet always shows the stroke letters. For a right lead the cues are as follows.

| Letter | Stroke | Where to play | Hand | Console colour |
| --- | --- | --- | --- | --- |
| D | Dum | Centre | Right | Kick blue |
| T | Tek | Rim | Right | Snare blue |
| K | Ka | Rim | Left | Hi-hat blue |

K means Ka throughout a darbuka exercise. Preserve its existing meaning for drum kit. Use the [verified FreePats takes](samples.md) as listening cues. The second rim take has no documented hand. Keep the credits with the audio.

### Four starting rhythms

These are simple teaching versions. Players also use variations and fills. The [Maqsum family lesson](https://darbuka.org/study/rhythms/maqsum-baladi-saidi/) gives the three basic four-beat patterns. The [rhythm identification lesson](https://darbuka.org/study/rhythms/identifying-rhythms/) explains Malfuf’s 3 + 3 + 2 grouping. Names link to MaqamWorld’s meter and listening examples.

Each group below lasts one quarter-note beat. Each character lasts one sixteenth. A dot is a rest. A dash continues the previous stroke without a new attack. Spelling and holds are our editorial choices for these exercises.

| Rhythm | Meter | Grid fixture | Listen for |
| --- | --- | --- | --- |
| [Maqsum](https://www.maqamworld.com/en/iqaa/maqsum.php) | 4/4 | `D-T- ..T- D-.. T-..` | Low then high on beat 1 |
| [Baladi](https://www.maqamworld.com/en/iqaa/baladi.php) | 4/4 | `D-D- ..T- D-.. T-..` | Two low strokes at the start |
| [Saidi](https://www.maqamworld.com/en/iqaa/saidi.php) | 4/4 | `D-T- ..D- D-.. T-..` | Two low strokes across beats 2 and 3 |
| [Malfuf](https://www.maqamworld.com/en/iqaa/malfuf.php) | 2/4 | `D--T --T-` | Attacks on sixteenths 1, 4 and 7 |

Use stable built-in IDs, for example `rhythm:maqsum`. Follow [ADR 0008](../../docs/adr/0008-examples-are-built-in-and-read-only.md) and [ADR 0019](../../docs/adr/0019-clean-runs-kept-on-the-exercise.md). The built-ins are read-only, their practice changes temporary and their clean runs local to the device. A copy takes the current practice settings, gets a fresh ID and starts with empty history.

## The screens

- **Browser.** Place Drum kit and Darbuka above Collections in the existing Browser and phone Exercises panel. The kit keeps its current collections. Darbuka has Library and Rhythms. The first switch opens Maqsum at a Normal of 90 BPM. Later switches restore the last valid exercise for that instrument. Opening any exercise selects its instrument. Stop the player and save pending edits. If saving fails, stay on the exercise with edits and history intact and offer retry or export. On success clear selection, clipboard and undo history, then switch. The desktop keeps one frame for both instruments, so nothing moves, and carries editing across when the other exercise can be edited. A phone opens practising. Keep the Metronome independent.
- **Library.** Filter search, counts and bulk actions to the selected instrument. Share folder names. Keep empty folders visible. Explain that renaming a shared folder affects both instruments. Show any hidden members before removing a folder and preserve the exercises. Export all includes both instruments. A new darbuka exercise starts with one empty bar and a choice of 4/4 or 2/4. Keep the meter fixed across its bars.
- **Practice.** Start on the white sheet. Set one percussion line per system, stems up and D, T or K beneath each attack. Keep the normal bar ruler, loop, count, page turns and Stand view. The same line is written and played straight. Hide the kit view switch, sticking patterns, feet and groove controls. Keep tempo presets, Lead hand, Click, Line, Count-in, Call and response, clean runs and the loop. The header’s Mix row reads Groove, Click, Line on the kit and Click, Line on darbuka, so hiding Groove leaves no gap. The kit’s own levels and mutes return untouched.
- **Editor.** Use [A, stroke first](prototype.md), the owner’s choice on 15 December 2026. Four cells per beat, four beats across a wide desk and two per row on a phone. A 2/4 bar has one pair. Show the count and the printed letter. Put a dash through a held position. Use the [existing stroke tokens](../console-redesign/spec.md) on the grid and strips, and the light versions on the white sheet. A ring or line marks selection and playback. Provide the stroke name, beat, subdivision and state to assistive technology. Keep the score in view.
- **Help.** Add a short Practice guide entry using the first lesson. Explain K in each instrument. Include a one-bar Malfuf exercise that can be tried with the click.

## Entry rules

Choose D, T or K to hear and arm a stroke. Enter one sixteenth at a time. Tapping the same attack removes it and its hold. A different stroke replaces it with the length preserved. Adding a stroke inside a hold splits it, inheriting the remaining length. Hold is the fourth choice beside the strokes. With it chosen, tapping the empty position right after a stroke or its hold extends it, and tapping a held position ends the hold just before it. Dragging from the stroke also works. Stop at the next attack or the barline. A hold changes the written duration. It never stretches or retriggers the recording. Deleting the attack clears all its continuations.

Use the normal bar commands and undo history. Keep arrows, D/T/K, deletion, undo/redo and Escape scoped to the editor. This is the darbuka’s own interaction alongside the kit’s [selection model](../../docs/adr/0020-one-console-layout-replaces-the-looks.md). Retain [grid entry](../../docs/adr/0009-grid-only-entry.md) and [drag to hold](../../docs/adr/0003-grid-positions-and-drag-to-hold.md). Ticket 08 records the decision in an ADR.

## Implementation boundaries

1. **Exercise and storage.** Use an instrument-tagged union in [model.ts](../../src/core/model.ts). Share identity, name, folder, last opened, lead, runs and relevant practice fields. Narrow drum kit before reading its rows and settings. A darbuka bar holds ordered attacks with a stroke, a zero-based sixteenth position and a positive length in sixteenths. Allow silence and multiple bars. Derive gaps and continuations. Each position can sound at most once. The letter strings above are test fixtures only.
2. **Compatibility.** The current exercise schema is 12. Use 13 for both [migration](../../src/core/migrate.ts) and [transfer](../../src/core/transfer.ts). Preserve the existing IndexedDB stores in [repository.ts](../../src/app/repository.ts), and the database at version 3. Migrate old exercises to drum kit. Reject unknown current tags, out-of-range or overlapping attacks and unsupported future imports before writing anything. Keep newer local records untouched. Preflight against all local IDs including hidden records. Reject repeated IDs inside a single file. A local conflict across instruments or with a newer record can only be skipped or kept as a copy with a fresh ID. Reserve Replace for the same supported instrument. Test both restore paths, including mixed folders and duplicate IDs. Migrating moves every kit exercise to 13, so going back to code that reads only 12 would hide the whole Library. Recover with a build that reads 13 and hides darbuka.
3. **Clock and sound.** Separate the exercise’s instrument from the sound names in [schedule.ts](../../src/core/schedule.ts). Convert a step to three of the existing twelve ticks per beat. Emit one timed Line event per attack with a stable identity, and route its sound through the shared player. Keep one [timeline](../../src/core/timeline.ts) for audio, page turns and beat highlighting. [Call and response](../call-and-response/spec.md) repeats the loop range silently, including Click. Count in once. Editing previews only the current bar. A tied continuation carries the original identity.
4. **Drawing.** Derive the strip, rests, beams, ties and captions from the same attacks. Use the existing speller where it fits. The core must stay free of rendering and audio APIs. Put VexFlow and sample loading in the existing feature folders. Load the darbuka’s recordings apart from the kit’s, so a missing one never silences the kit or the Metronome. A failed download should allow retry. The prototype’s independent clock and synthesized fallback stay in the experiment.
5. **Scope.** Leave animated hands for the owner’s drawings. Extra strokes, ornaments, cross-bar holds, triplets, custom meter changes and importing a drum kit line as darbuka are outside the first release.

## Build order

| Ticket | Deliverable | Depends on |
| --- | --- | --- |
| [01](issues/01-failed-saves.md) | A failed save is shown and can be retried (kit too) | — |
| [02](issues/02-exercise-and-transfer.md) | Tagged exercises, safe migration and mixed backups | 01 |
| [03](issues/03-rhythms-and-schedule.md) | Read-only rhythms and timed Line events | 02 |
| [04](issues/04-darbuka-audio.md) | Sampled playback on the existing clock | 03 |
| [05](issues/05-notation-and-strips.md) | Single-line score and Library strips | 03 |
| [06](issues/06-browser-and-practice.md) | Browser, saved copies and Practice | 01, 04, 05 |
| [07](issues/07-step-editor.md) | Editable bars with holds and undo | 06 |
| [08](issues/08-release-checks.md) | Help, compatibility and a build to try | 07 |
| [09](issues/09-owner-checks.md) | By ear, on a phone, and the go-ahead (the owner) | 08 |

Ticket 01 merges to `main` like any other. Build 02–08 on one branch, `feature/darbuka-mode`, with a commit or more for each ticket. This is an exception to [ADR 0001](../../docs/adr/0001-branching-and-releases.md)’s short branches: `main` deploys at once and the move to schema 13 can’t be undone on a drummer’s device, so it ships only with everything that reads it. Open a draft pull request into `main` early. That runs CI without deploying. Bring `main` in as it moves, and recheck the schema number each time.

Begin each ticket with its failing behavior check. Vitest here runs in Node with no DOM, so it covers the core, the store and the engine. Check layout, touch and drawing in a real browser. Use fixtures and disposable databases throughout, and never the owner’s own Library. The prototype is at `536a59a` on the local branch `chore/darbuka-prototype`, which is never merged.
