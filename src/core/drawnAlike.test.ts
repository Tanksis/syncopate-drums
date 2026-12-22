import { describe, expect, it } from 'vitest'
import type { KitExercise } from './model'
import { newDarbukaExercise, newExercise, restBar } from './model'
import { drawnAlike } from './drawnAlike'

const base = (): KitExercise => newExercise({ id: 'a', now: 1000 })

describe('drawnAlike', () => {
  it('is the same when only the tempo changes', () => {
    const e = base()
    expect(drawnAlike(e, { ...e, practice: { ...e.practice, bpm: 120 } })).toBe(true)
  })

  it('is the same when the normal tempo is set or changed', () => {
    const e = base()
    expect(drawnAlike(e, { ...e, practice: { ...e.practice, normalBpm: 96 } })).toBe(true)
    const withNormal = { ...e, practice: { ...e.practice, normalBpm: 96 } }
    expect(drawnAlike(withNormal, { ...withNormal, practice: { ...withNormal.practice, normalBpm: 100 } })).toBe(true)
  })

  it('is the same when the name, folder or last opened time changes', () => {
    const e = base()
    expect(drawnAlike(e, { ...e, name: 'Rock beat' })).toBe(true)
    expect(drawnAlike(e, { ...e, folderId: 'folder-1' })).toBe(true)
    expect(drawnAlike(e, { ...e, lastOpened: 5000 })).toBe(true)
  })

  it('is the same when clean runs are added or changed', () => {
    const e = base()
    expect(drawnAlike(e, { ...e, cleanRuns: [{ bpm: 96, at: 1 }] })).toBe(true)
    const withRuns = { ...e, cleanRuns: [{ bpm: 96, at: 1 }] }
    expect(drawnAlike(withRuns, { ...withRuns, cleanRuns: [{ bpm: 104, at: 2 }] })).toBe(true)
  })

  it('is different when the bars change', () => {
    const e = base()
    expect(drawnAlike(e, { ...e, bars: [restBar(), restBar()] })).toBe(false)
  })

  it('is different when the time signature changes', () => {
    const e = base()
    expect(drawnAlike(e, { ...e, timeSignature: '3/4' })).toBe(false)
  })

  it('is different when the sticking changes', () => {
    const e = base()
    expect(drawnAlike(e, { ...e, sticking: 'alternate' })).toBe(false)
  })

  it('is different when the lead hand changes', () => {
    const e = base()
    expect(drawnAlike(e, { ...e, leadHand: 'L' })).toBe(false)
  })

  it('is different when the id changes', () => {
    const e = base()
    expect(drawnAlike(e, { ...e, id: 'b' })).toBe(false)
  })

  it('is different when the practice loop range, pattern, bass drum, hi-hat foot or swing changes', () => {
    const e = base()
    expect(drawnAlike(e, { ...e, practice: { ...e.practice, loopRange: { first: 0, last: 0 } } })).toBe(false)
    expect(drawnAlike(e, { ...e, practice: { ...e.practice, pattern: 'ride' } })).toBe(false)
    expect(drawnAlike(e, { ...e, practice: { ...e.practice, bassDrum: 'feathered' } })).toBe(false)
    expect(drawnAlike(e, { ...e, practice: { ...e.practice, hihatFoot: 'quarters' } })).toBe(false)
    expect(drawnAlike(e, { ...e, practice: { ...e.practice, swing: 2 / 3 } })).toBe(false)
  })

  it('treats a darbuka exercise by its bars and time signature, not its tempo', () => {
    const d = newDarbukaExercise({ id: 'd', now: 1000, timeSignature: '4/4' })
    expect(drawnAlike(d, { ...d, practice: { ...d.practice, bpm: 100 } })).toBe(true)
    expect(drawnAlike(d, { ...d, bars: [{ attacks: [] }, { attacks: [] }] })).toBe(false)
  })
})
