import { describe, expect, it } from 'vitest'
import { duplicateExercise, newExercise, rhythmExercises, rudimentExercises } from '@/core'
import { practiceInspectorRows } from './Inspector'

describe('practice Inspector rows', () => {
  it('makes every practice setting reachable for an ordinary exercise', () => {
    expect(practiceInspectorRows(newExercise({ id: 'e1', now: 0 }))).toEqual({
      Time: ['Meter', 'Swing'],
      Groove: ['Pattern', 'Bass drum', 'Hi-hat foot'],
      Sticking: ['Mode', 'Lead'],
      Playback: ['Tempo', 'Count-in', 'Loop', 'Call and response', 'Click'],
      'Tempo presets': [],
    })
  })

  it('hides the built-in pattern and sticking mode for rudiments but keeps lead hand', () => {
    expect(practiceInspectorRows(rudimentExercises()[0])).toEqual({
      Time: ['Meter', 'Swing'],
      Groove: ['Bass drum', 'Hi-hat foot'],
      Sticking: ['Lead'],
      Playback: ['Tempo', 'Count-in', 'Loop', 'Call and response', 'Click'],
      'Tempo presets': [],
    })
  })

  it('has nothing of the kit’s alone on the darbuka, and a tip for a rhythm but not its copy', () => {
    const maqsum = rhythmExercises()[0]
    const rows = {
      Time: ['Meter'],
      Strokes: ['Lead'],
      Playback: ['Tempo', 'Count-in', 'Loop', 'Call and response', 'Click'],
      'Tempo presets': [],
    }
    expect(practiceInspectorRows(maqsum)).toEqual({ ...rows, 'Practice tip': [] })
    expect(practiceInspectorRows(duplicateExercise(maqsum, { id: 'mine', now: 1 }))).toEqual(rows)
  })
})
