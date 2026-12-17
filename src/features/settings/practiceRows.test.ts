import { describe, expect, it } from 'vitest'
import { duplicateExercise, newExercise, rhythmExercises, rudimentExercises } from '@/core'
import { practiceRows, settingValue } from './practiceRows'

describe('practice rows', () => {
  it('makes every practice setting reachable for an ordinary exercise', () => {
    expect(practiceRows(newExercise({ id: 'e1', now: 0 }))).toEqual({
      Time: ['Meter', 'Swing'],
      Groove: ['Pattern', 'Bass drum', 'Hi-hat foot'],
      Sticking: ['Mode', 'Lead'],
      Playback: ['Tempo', 'Count-in', 'Loop', 'Call and response', 'Click'],
      'Tempo presets': [],
    })
  })

  it('hides the built-in pattern and sticking mode for rudiments but keeps lead hand', () => {
    expect(practiceRows(rudimentExercises()[0])).toEqual({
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
    expect(practiceRows(maqsum)).toEqual({ ...rows, 'Practice tip': [] })
    expect(practiceRows(duplicateExercise(maqsum, { id: 'mine', now: 1 }))).toEqual(rows)
  })
})

describe('a setting’s value', () => {
  const kit = newExercise({ id: 'e1', now: 0 })

  it('reads as its control names it', () => {
    const practice = { ...kit.practice, swing: 2 / 3, pattern: 'ride' as const, bassDrum: 'feathered' as const, hihatFoot: 'twoAndFour' as const, bpm: 96 }
    const exercise = { ...kit, practice, leadHand: 'L' as const, sticking: 'natural' as const }
    const names = ['Meter', 'Swing', 'Pattern', 'Bass drum', 'Hi-hat foot', 'Mode', 'Lead', 'Tempo'] as const
    expect(names.map((name) => settingValue(name, exercise))).toEqual(['4/4', 'Triplet', 'Ride', 'Feathered', '2 & 4', 'Natural', 'L', '96 BPM'])
  })

  it('refuses the darbuka a setting only the kit has', () => {
    const maqsum = rhythmExercises()[0]
    expect(settingValue('Meter', maqsum)).toBe('4/4')
    expect(() => settingValue('Swing', maqsum)).toThrow()
  })
})
