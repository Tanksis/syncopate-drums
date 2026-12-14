# 07: Note selection in the core

**What to build:** the pure functions click-to-select editing needs (ADR 0020), in `src/core/`.

- `NoteSelection`: bar, row (`snare` | `kick`), grid position.
- `selectAt(exercise, bar, row, position)`: the note struck at or held through that position, or none.
- `moveSelection(exercise, selection, direction)`: left and right by grid position, crossing bars at the ends; up and down between the rows.
- `selectionAfterEdit(before, after, selection)`: the selection follows its note through a hold change or a beat's grid switch, and is cleared when its note is removed.
- `withMark(exercise, selection, mark)` and `withHand(exercise, selection, 'auto' | 'R' | 'L')`, over the existing mark and sticking-override operations. A mark on a kick, or on a held continuation, is refused as now.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] The functions, exported from `src/core/index.ts`
- [ ] Unit tests: selection on hits and holds, moves across bars, following through a grid switch, clearing on delete, marks and hands through a selection, a lead-hand L mirror
- [ ] CONTEXT.md: **Selected note**
