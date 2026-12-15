# 01. Save and exchange drum kit and darbuka exercises

**Status:** needs-triage

**Blocked by:** none

A drummer can keep both instruments in one Library and take a backup without losing either. Follow the [spec](../spec.md) and the existing migration path through storage and import.

## RED

- [ ] First write a failing Vitest test through `exportFile` and `parseImport`. Round-trip a two-bar darbuka exercise with a held Ka, a silent bar, left lead, loop, Normal tempo and clean run alongside a kit exercise in the same folder. Assert both exercises and their folder survive exactly, and no device settings travel.

## Scope and acceptance

- [ ] Give exercises an `instrument` tag, `drum-kit` or `darbuka`. Keep shared identity, filing, practice and history data. Narrow callers by instrument. The [two rows in ADR 0005](../../../docs/adr/0005-snare-row-and-kick-row.md) belong to the kit. Darbuka has one line of actual strokes, with no invented kit notes, sticking mode, swing, groove or feet.
- [ ] Validate one or more bars in a single meter, 4/4 or 2/4. Each bar has 16 or 8 sixteenth positions. D, T and K occupy one or more consecutive positions up to the next attack or barline. Reject unknown strokes, fractional or out-of-range positions, zero-length holds and overlaps. Keep fixture punctuation out of storage.
- [ ] Advance the exercise schema from 12 to 13. Existing untagged exercises migrate once to drum kit on both load and import. Cover a legacy bass-only file and a v12 kit with marks, overrides, swing, groove and runs. Preserve their current behavior.
- [ ] Refuse an entire import with a damaged member, missing current tag, unknown instrument or newer file or exercise version, with a reason. An older reader refuses the new export. Leave newer local records untouched and out of the Library.
- [ ] Check Replace, Keep both and Skip on mixed imports, plus reload after saving. Keep the core pure and typecheck all consumers. Rhythm content, playback and UI follow in 02–06.
- [ ] Preflight against hidden newer records and cross-instrument collisions. Never overwrite either. Allow Skip and Keep both with a new ID. Offer Replace only for the same supported instrument. Reject duplicate IDs within one file. Exercise writes from a stale tab after an upgrade. Keep the v13 migration off main until 07.
