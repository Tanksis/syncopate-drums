import { describe, expect, it } from 'vitest'
import type { EditCommand, EditorState } from './editor'
import { applyEdit, newEditorState } from './editor'
import { newExercise } from './model'
import { patternStrip } from './patternStrip'

/** A new one-bar 4/4 exercise with these edits made. */
function edited(...commands: EditCommand[]) {
  let state: EditorState = newEditorState(newExercise({ id: 'e1', now: 0 }))
  for (const command of commands) state = applyEdit(state, command)
  return state.exercise
}

const snare = (beat: number, position: number, bar = 0) => ({ type: 'toggleGridPosition' as const, row: 'snare' as const, bar, beat, position })

describe('patternStrip', () => {
  it('marks each struck snare note on its grid position, until the next', () => {
    const strip = patternStrip(edited(snare(0, 0), snare(0, 2), snare(1, 0)))
    expect(strip.bars).toBe(1)
    expect(strip.barTicks).toBe(48)
    expect(strip.marks.map(({ start, length }) => [start, length])).toEqual([
      [0, 6],
      [6, 6],
      [12, 12],
    ])
  })

  it('draws a held note as long as its hold', () => {
    const strip = patternStrip(edited(snare(0, 0), { type: 'setHold', from: { row: 'snare', bar: 0, beat: 0, position: 0 }, to: { row: 'snare', bar: 0, beat: 1, position: 2 } }))
    expect(strip.marks[0]).toMatchObject({ start: 0, length: 18 })
  })

  it('leaves the kicks out', () => {
    const strip = patternStrip(edited(snare(0, 0), { type: 'toggleGridPosition', row: 'kick', bar: 0, beat: 2, position: 0 }))
    expect(strip.marks).toHaveLength(1)
  })

  it('puts a triplet beat’s notes on the triplet grid', () => {
    const strip = patternStrip(edited({ type: 'setBeatGrid', bar: 0, beat: 1, triplet: true }, snare(1, 0), snare(1, 1), snare(1, 2)))
    expect(strip.marks.map((m) => m.start)).toEqual([12, 16, 20])
  })

  it('shows the first four bars of a longer exercise', () => {
    let exercise = edited(snare(0, 0))
    exercise = { ...exercise, bars: Array.from({ length: 6 }, () => exercise.bars[0]) }
    const strip = patternStrip(exercise)
    expect(strip.bars).toBe(4)
    expect(strip.marks.map((m) => m.bar)).toEqual([0, 1, 2, 3])
    expect(patternStrip(exercise, 2).bars).toBe(2)
  })

  it('reads 6/8 as two beats of three eighths', () => {
    const strip = patternStrip(edited({ type: 'setTimeSignature', timeSignature: '6/8' }, snare(0, 0), snare(0, 1), snare(1, 2)))
    expect(strip.barTicks).toBe(24)
    expect(strip.marks.map((m) => m.start)).toEqual([0, 4, 20])
  })
})
