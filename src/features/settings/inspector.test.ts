import { describe, expect, it } from 'vitest'
import { practiceInspectorRows } from './Inspector'

describe('practice Inspector rows', () => {
  it('makes every practice setting reachable for an ordinary exercise', () => {
    expect(practiceInspectorRows(false)).toEqual({
      Time: ['Meter', 'Swing'],
      Groove: ['Pattern', 'Bass drum', 'Hi-hat foot'],
      Sticking: ['Mode', 'Lead'],
      Playback: ['Tempo', 'Count-in', 'Loop', 'Call and response', 'Click'],
      'Tempo presets': [],
    })
  })

  it('hides the built-in pattern and sticking mode for rudiments but keeps lead hand', () => {
    expect(practiceInspectorRows(true)).toEqual({
      Time: ['Meter', 'Swing'],
      Groove: ['Bass drum', 'Hi-hat foot'],
      Sticking: ['Lead'],
      Playback: ['Tempo', 'Count-in', 'Loop', 'Call and response', 'Click'],
      'Tempo presets': [],
    })
  })
})
