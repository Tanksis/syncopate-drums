import { describe, expect, it } from 'vitest'
import type { Bar, KitExercise, NoteSelection, Row } from './index'
import {
  applyEdit,
  clearBeatToDownbeat,
  marksAt,
  moveSelection,
  newEditorState,
  newExercise,
  restBar,
  selectAt,
  selectionAfterEdit,
  setBeat,
  setHold,
  sticking,
  toggleHit,
  withHand,
  withMark,
} from './index'

/** An exercise of the given bars, each a list of beats in GRID figure form per row. */
function exerciseOf(bars: { snare?: string[]; kick?: string[] }[], settings: Partial<KitExercise> = {}): KitExercise {
  let written: Bar[] = bars.map(() => restBar())
  bars.forEach((bar, b) => {
    for (const row of ['snare', 'kick'] as Row[]) {
      bar[row]?.forEach((hits, beat) => {
        written = setBeat(written, row, b, beat, hits)
      })
    }
  })
  return { ...newExercise({ id: 'e', now: 0 }), bars: written, ...settings }
}

const at = (row: Row, bar: number, beat: number, position: number): NoteSelection => ({ row, bar, beat, position })

describe('selectAt', () => {
  const exercise = exerciseOf([{ snare: ['x.x.', '....', 'x.x', 'x...'], kick: ['x...'] }])

  it('selects the note struck at a position', () => {
    expect(selectAt(exercise, at('snare', 0, 0, 2))).toEqual(at('snare', 0, 0, 2))
    expect(selectAt(exercise, at('kick', 0, 0, 0))).toEqual(at('kick', 0, 0, 0))
  })

  it('selects the note held through a position, on a triplet beat too', () => {
    expect(selectAt(exercise, at('snare', 0, 0, 1))).toEqual(at('snare', 0, 0, 0))
    expect(selectAt(exercise, at('snare', 0, 2, 1))).toEqual(at('snare', 0, 2, 0))
    expect(selectAt(exercise, at('snare', 0, 3, 3))).toEqual(at('snare', 0, 3, 0))
  })

  it('selects a note held on into later beats from a tied continuation', () => {
    const held = { ...exercise, bars: setHold(exercise.bars, at('snare', 0, 0, 2), at('snare', 0, 2, 0)) }
    expect(selectAt(held, at('snare', 0, 1, 0))).toEqual(at('snare', 0, 0, 2))
    expect(selectAt(held, at('snare', 0, 1, 3))).toEqual(at('snare', 0, 0, 2))
  })

  it('selects a note tied over the barline from the bar after', () => {
    const two = exerciseOf([{ snare: ['x...', '....', '....', 'x...'] }, { snare: ['x...'] }])
    const tied = applyEdit(newEditorState(two), { type: 'tieOverBarline', bar: 1, row: 'snare' }).exercise
    expect(selectAt(tied, at('snare', 1, 0, 2))).toEqual(at('snare', 0, 3, 0))
  })

  it('selects nothing at an empty position, or off the grid', () => {
    expect(selectAt(exercise, at('snare', 0, 1, 0))).toBeNull()
    expect(selectAt(exercise, at('kick', 0, 1, 2))).toBeNull()
    expect(selectAt(exercise, at('snare', 0, 2, 3))).toBeNull()
    expect(selectAt(exercise, at('snare', 4, 0, 0))).toBeNull()
  })
})

describe('moveSelection', () => {
  const exercise = exerciseOf([
    { snare: ['x.x.', '....', '....', '...x'], kick: ['....', 'x...'] },
    { snare: ['.x.', 'x...'], kick: ['..x'] },
  ])

  it('moves right and left from note to note, skipping holds and empty positions', () => {
    expect(moveSelection(exercise, at('snare', 0, 0, 0), 'right')).toEqual(at('snare', 0, 0, 2))
    expect(moveSelection(exercise, at('snare', 0, 0, 2), 'right')).toEqual(at('snare', 0, 3, 3))
    expect(moveSelection(exercise, at('snare', 0, 3, 3), 'left')).toEqual(at('snare', 0, 0, 2))
  })

  it('crosses into the bar after and the bar before, on a triplet beat too', () => {
    expect(moveSelection(exercise, at('snare', 0, 3, 3), 'right')).toEqual(at('snare', 1, 0, 1))
    expect(moveSelection(exercise, at('snare', 1, 0, 1), 'left')).toEqual(at('snare', 0, 3, 3))
  })

  it('stays at either end of the exercise', () => {
    const first = at('snare', 0, 0, 0)
    const last = at('snare', 1, 1, 0)
    expect(moveSelection(exercise, first, 'left')).toBe(first)
    expect(moveSelection(exercise, last, 'right')).toBe(last)
  })

  it('moves down to the kick and up to the snare, at the same position or the nearest in the bar', () => {
    expect(moveSelection(exercise, at('kick', 0, 1, 0), 'up')).toEqual(at('snare', 0, 0, 2))
    expect(moveSelection(exercise, at('snare', 0, 0, 2), 'down')).toEqual(at('kick', 0, 1, 0))
    // On a triplet beat: the kick nearest in the bar, and back up to the snare note held over it.
    expect(moveSelection(exercise, at('snare', 1, 0, 1), 'down')).toEqual(at('kick', 1, 0, 2))
    expect(moveSelection(exercise, at('kick', 1, 0, 2), 'up')).toEqual(at('snare', 1, 0, 1))
  })

  it('stays where there is no row that way, or no note in the other row of the bar', () => {
    const snare = at('snare', 0, 0, 0)
    const kick = at('kick', 0, 1, 0)
    expect(moveSelection(exercise, snare, 'up')).toBe(snare)
    expect(moveSelection(exercise, kick, 'down')).toBe(kick)
    const noKicks = exerciseOf([{ snare: ['x...'] }])
    expect(moveSelection(noKicks, snare, 'down')).toBe(snare)
  })
})

describe('selectionAfterEdit', () => {
  const before = exerciseOf([{ snare: ['x.x.', 'x...'] }])
  const edited = (bars: Bar[]) => ({ ...before, bars })

  it('keeps the selection through a change to its hold', () => {
    const selection = at('snare', 0, 0, 2)
    const after = edited(setHold(before.bars, selection, at('snare', 0, 0, 3)))
    expect(after.bars).not.toEqual(before.bars)
    expect(selectionAfterEdit(before, after, selection)).toBe(selection)
  })

  it('follows its note through a grid switch that keeps it, either way', () => {
    const triplet = exerciseOf([{ snare: ['x...', 'x.x'] }])
    const selection = at('snare', 0, 1, 0)
    const straight = applyEdit(newEditorState(triplet), { type: 'setBeatGrid', bar: 0, beat: 1, triplet: false }).exercise
    expect(selectionAfterEdit(triplet, straight, selection)).toBe(selection)
    const back = applyEdit(newEditorState(straight), { type: 'setBeatGrid', bar: 0, beat: 1, triplet: true }).exercise
    expect(selectionAfterEdit(straight, back, selection)).toBe(selection)
  })

  it('clears the selection when a grid switch made by the other row clears its note', () => {
    const straight = exerciseOf([{ snare: ['x...', 'x.x.'] }])
    // A kick triplet group puts the beat on the triplet grid, clearing the snare's & to its downbeat.
    const triplet = { ...straight, bars: setBeat(straight.bars, 'kick', 0, 1, 'x.x') }
    expect(selectionAfterEdit(straight, triplet, at('snare', 0, 1, 2))).toBeNull()
    expect(selectionAfterEdit(straight, triplet, at('snare', 0, 1, 0))).toEqual(at('snare', 0, 1, 0))
  })

  it('clears the selection when its note is deleted, a held note whole', () => {
    const selection = at('snare', 0, 0, 2)
    expect(selectionAfterEdit(before, edited(toggleHit(before.bars, 'snare', 0, 0, 2)), selection)).toBeNull()
    const held = edited(setHold(before.bars, at('snare', 0, 1, 0), at('snare', 0, 2, 2)))
    const deleted = { ...held, bars: toggleHit(held.bars, 'snare', 0, 1, 0) }
    expect(selectionAfterEdit(held, deleted, at('snare', 0, 1, 0))).toBeNull()
  })

  it('clears the selection when its note is cleared by a grid switch', () => {
    const cleared = edited(clearBeatToDownbeat(before.bars, 0, 0))
    expect(selectionAfterEdit(before, cleared, at('snare', 0, 0, 2))).toBeNull()
    expect(selectionAfterEdit(before, cleared, at('snare', 0, 0, 0))).toEqual(at('snare', 0, 0, 0))
  })

  it('keeps no selection, and drops one that was not on a struck note', () => {
    expect(selectionAfterEdit(before, before, null)).toBeNull()
    expect(selectionAfterEdit(before, before, at('snare', 0, 0, 1))).toBeNull()
  })
})

describe('withMark', () => {
  const exercise = exerciseOf([{ snare: ['x.x.'], kick: ['x...'] }])
  const marks = (e: KitExercise, position: number) =>
    marksAt(newEditorState(e), { row: 'snare', bar: 0, beat: 0, position })

  it('toggles a mark on the selected snare note, replacing one in the same field', () => {
    const accented = withMark(exercise, at('snare', 0, 0, 2), 'accent')
    expect(marks(accented, 2)).toEqual(['accent'])
    expect(marks(accented, 0)).toEqual([])
    const flammed = withMark(withMark(accented, at('snare', 0, 0, 2), 'ghost'), at('snare', 0, 0, 2), 'flam')
    expect(marks(flammed, 2)).toEqual(['ghost', 'flam'])
    expect(marks(withMark(flammed, at('snare', 0, 0, 2), 'flam'), 2)).toEqual(['ghost'])
  })

  it('refuses a kick, or a position the note is only held through', () => {
    expect(withMark(exercise, at('kick', 0, 0, 0), 'accent')).toBe(exercise)
    expect(withMark(exercise, at('snare', 0, 0, 1), 'accent')).toBe(exercise)
  })

  it('leaves the selection on its note', () => {
    const selection = at('snare', 0, 0, 2)
    expect(selectionAfterEdit(exercise, withMark(exercise, selection, 'drag'), selection)).toBe(selection)
  })
})

describe('withHand', () => {
  const exercise = exerciseOf([{ snare: ['x.x.'], kick: ['....', 'x...'] }], { sticking: 'natural' })
  const shown = (e: KitExercise) => sticking(e).filter((n) => n.row === 'snare').map((n) => n.shown)

  it('sets an override with the other hand, and Auto clears it', () => {
    expect(shown(exercise)).toEqual(['R', 'L'])
    const left = withHand(exercise, at('snare', 0, 0, 0), 'L')
    expect(shown(left)).toEqual(['L', 'L'])
    expect(left.bars[0].snare[0]).toMatchObject({ override: 'L' })
    const auto = withHand(left, at('snare', 0, 0, 0), 'auto')
    expect(shown(auto)).toEqual(['R', 'L'])
    expect(auto.bars[0].snare[0]).not.toHaveProperty('override')
  })

  it('clears the override when given the computed hand, and changes nothing when already so', () => {
    const left = withHand(exercise, at('snare', 0, 0, 0), 'L')
    expect(withHand(left, at('snare', 0, 0, 0), 'R').bars[0].snare[0]).not.toHaveProperty('override')
    expect(withHand(exercise, at('snare', 0, 0, 0), 'R')).toBe(exercise)
    expect(withHand(exercise, at('snare', 0, 0, 2), 'auto')).toBe(exercise)
    expect(withHand(left, at('snare', 0, 0, 0), 'L')).toBe(left)
  })

  it('stores the hand as for a right lead under Lead hand L, which mirrors it', () => {
    const leftLead = { ...exercise, leadHand: 'L' as const }
    expect(shown(leftLead)).toEqual(['L', 'R'])
    const right = withHand(leftLead, at('snare', 0, 0, 0), 'R')
    expect(shown(right)).toEqual(['R', 'R'])
    expect(right.bars[0].snare[0]).toMatchObject({ override: 'L' })
    expect(shown({ ...right, leadHand: 'R' })).toEqual(['L', 'L'])
  })

  it('refuses a kick, a held position, or sticking off', () => {
    expect(withHand(exercise, at('kick', 0, 1, 0), 'L')).toBe(exercise)
    expect(withHand(exercise, at('snare', 0, 0, 1), 'L')).toBe(exercise)
    const off = { ...exercise, sticking: 'off' as const }
    expect(withHand(off, at('snare', 0, 0, 0), 'L')).toBe(off)
  })
})
