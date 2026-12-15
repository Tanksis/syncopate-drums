import { describe, expect, it } from 'vitest'
import { limbLanes, limbRows, limbStepTicks } from './limbs'
import type { KitExercise, PracticeSettings } from './model'
import { newExercise } from './model'
import { applyEdit, newEditorState } from './editor'

/** A one-bar 4/4 exercise with snare hits at the given grid positions of beat 1 (16ths), and these practice settings. */
function exercise(practice: Partial<PracticeSettings>, hits: number[] = [], marks: { position: number; mark: 'ghost' | 'accent' }[] = []): KitExercise {
  let state = newEditorState(newExercise({ id: 'e1', now: 0 }))
  for (const position of hits) state = applyEdit(state, { type: 'toggleGridPosition', row: 'snare', bar: 0, beat: 0, position })
  for (const { position, mark } of marks) state = applyEdit(state, { type: 'toggleMark', row: 'snare', bar: 0, beat: 0, position, mark })
  return { ...state.exercise, practice: { ...state.exercise.practice, ...practice } }
}

const lane = (lanes: ReturnType<typeof limbLanes>, limb: string) => lanes.lanes.find((l) => l.limb === limb)

describe('limbLanes', () => {
  it('shows straight hi-hat eighths on the sixteenth grid, the offbeats soft', () => {
    const lanes = limbLanes(exercise({ pattern: 'hihatEighths' }, [0]), 0)
    expect(lanes.steps).toEqual([4, 4, 4, 4])
    const hand = lane(lanes, 'rightHand')!
    expect(hand.label).toBe('Hi-hat')
    expect(hand.steps.slice(0, 4)).toEqual(['hit', null, 'soft', null])
    expect(lane(lanes, 'leftHand')?.steps.slice(0, 4)).toEqual(['hit', null, null, null])
  })

  it('puts swung eighths on the triplet grid', () => {
    const lanes = limbLanes(exercise({ pattern: 'ride', swing: 2 / 3 }), 0)
    expect(lanes.steps).toEqual([3, 3, 3, 3])
    const ride = lane(lanes, 'rightHand')!
    expect(ride.label).toBe('Ride')
    // 1, 2 &, 3, 4 &: the & on the triplet's third.
    expect(ride.steps.map((s) => (s ? 'x' : '.')).join('')).toBe('x..x.xx..x.x')
  })

  it('leaves out the limbs that play nothing: a groove without hi-hat', () => {
    const lanes = limbLanes(exercise({ pattern: 'off', bassDrum: 'feathered' }, [0]), 0)
    expect(lanes.lanes.map((l) => l.limb)).toEqual(['leftHand', 'rightFoot'])
    expect(lane(lanes, 'rightFoot')?.steps.filter(Boolean)).toHaveLength(4)
  })

  it('shows an accent louder than the groove or line under it', () => {
    const lanes = limbLanes(exercise({}, [0, 2], [{ position: 2, mark: 'accent' }]), 0)
    expect(lane(lanes, 'leftHand')?.steps.slice(0, 4)).toEqual(['hit', null, 'accent', null])
  })

  it('shows a ghost note soft, and the hi-hat foot in its own lane', () => {
    const lanes = limbLanes(exercise({ hihatFoot: 'twoAndFour' }, [0, 2], [{ position: 2, mark: 'ghost' }]), 0)
    expect(lane(lanes, 'leftHand')?.steps.slice(0, 4)).toEqual(['hit', null, 'soft', null])
    expect(lane(lanes, 'leftFoot')).toMatchObject({ label: 'Hi-hat foot', steps: [null, null, null, null, 'hit', null, null, null, null, null, null, null, 'hit', null, null, null] })
  })
})

describe('limbRows', () => {
  it('keeps a row for a limb that plays in any bar, in limb order', () => {
    const snare = limbLanes(exercise({}, [0]), 0)
    const kick = limbLanes(exercise({ bassDrum: 'feathered' }), 0)
    expect(limbRows([kick, snare]).map((row) => row.limb)).toEqual(['leftHand', 'rightFoot'])
    expect(limbRows([])).toEqual([])
  })
})

describe('limbStepTicks', () => {
  it('spreads each beat\'s steps evenly over it', () => {
    expect(limbStepTicks([4, 3], [0, 12], false)).toEqual([0, 3, 6, 9, 12, 16, 20])
  })

  it('puts a swung let under the & it is written as', () => {
    expect(limbStepTicks([3, 3], [0, 6, 12], true)).toEqual([0, 3, 6, 12, 15, 18])
  })

  it('keeps a beat written as a triplet on its own notes, swung or not', () => {
    expect(limbStepTicks([3, 3], [0, 4, 8, 12, 18], true)).toEqual([0, 4, 8, 12, 15, 18])
  })

  it('leaves swung sixteenths where they are written', () => {
    expect(limbStepTicks([4], [0, 3, 6, 9], true)).toEqual([0, 3, 6, 9])
  })
})
