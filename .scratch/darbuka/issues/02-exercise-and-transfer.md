# 02. Save and exchange drum kit and darbuka exercises

**Status:** done (on `feature/darbuka-mode`, PR #223, 2026-12-15)

**Blocked by:** [01](01-failed-saves.md), for its storage tests

A drummer can keep both instruments in one Library and take a backup without losing either. Follow the [spec](../spec.md) and the existing migration path through storage and import.

## RED

- [x] First write a failing Vitest test through `exportFile` and `parseImport`. Round-trip a two-bar darbuka exercise with a held Ka, a silent bar, left lead, loop, Normal tempo and clean run alongside a kit exercise in the same folder. Assert both exercises and their folder survive exactly, and no device settings travel.

## The exercise

- [x] Give exercises an `instrument` tag, `drum-kit` or `darbuka`. Keep shared identity, filing, practice and history data. Narrow callers by instrument. The [two rows in ADR 0005](../../../docs/adr/0005-snare-row-and-kick-row.md) belong to the kit. Darbuka has one line of actual strokes, with no invented kit notes, sticking mode, swing, groove or feet. `Instrument` in [schedule.ts](../../../src/core/schedule.ts) already means a sound, so give the exercise's type another name.
- [x] Validate one or more bars in a single meter, 4/4 or 2/4. Each bar has 16 or 8 sixteenth positions. D, T and K occupy one or more consecutive positions up to the next attack or barline. Reject unknown strokes, fractional or out-of-range positions, zero-length holds and overlaps. Keep fixture punctuation out of storage.
- [x] Rules that compare whole exercises need a darbuka answer: an unchanged new one (either meter) is discarded on leaving, as on the kit, and `leftoverExamples` only ever matches kit exercises.

## Migration

- [x] Advance the exercise schema from 12 to 13. Existing untagged exercises migrate once to drum kit on both load and import, gaining the tag and nothing else. Cover a legacy bass-only file and a v12 kit with marks, overrides, swing, groove and runs. Preserve their current behavior.
- [x] Keep the database at version 3. The app has no handler for a version change, so a version 4 would leave the new app waiting behind any older tab, and an older build couldn't open the database again.
- [x] If one stored exercise can't be migrated, abort the whole transaction. Today the rows before it stay migrated.
- [x] Every save checks the stored row in the same transaction and refuses to replace one from a newer version. Newer rows stay untouched and out of the Library.

## Import

- [x] Refuse an entire import with a damaged member, missing current tag, unknown instrument or newer file or exercise version, with a reason. An older reader refuses the new export. Keep refusing repeated IDs in one file.
- [x] Check conflicts against every stored ID, hidden ones included. Today an import overwrites a hidden newer exercise, because only the Library's IDs are compared.
- [x] Replace only an exercise of the same instrument in a supported version. The dialog's one choice covers the whole file, so with Replace any conflict that can't be replaced is kept as a copy under a new ID, and the dialog says how many. When none can be replaced, offer only Skip and Keep both.
- [x] Check all three choices on a mixed file, then reload. Keep the core pure and typecheck all consumers. Rhythms, playback and screens follow in 03–07.

## Comments

The dialog's three wordings are in `src/features/library/importQuestion.ts`. It gives both reasons an exercise can't be replaced, joined by "or", and counts a hidden newer exercise as already in the library.

Where the ticket was silent:
- `importExercises` and the new `importConflicts` on the store are asynchronous, as both read storage afresh. If it can't be read, they reject and nothing is imported.
- One refused exercise in a batch means none of the batch is written. Those with unsaved edits show in 01's message, and Try again then saves each on its own.
- A delete leaves a newer row where it is.
- Imported exercises that couldn't be stored show in 01's message too.

Not tested: Safari, Firefox and real phones.
