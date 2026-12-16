// The Limbs view: what each limb plays in one bar, from the same played groove the audio uses.

import type { KitExercise } from './model'
import { DEFAULT_DEVICE_SETTINGS, TICKS_PER_BEAT, meter, swingOn } from './model'
import type { DarbukaSound, Instrument } from './schedule'
import { isDarbukaSound, schedule } from './schedule'

/** The four limbs, in the order their rows are shown. */
export type LimbId = 'rightHand' | 'leftHand' | 'rightFoot' | 'leftFoot'

/** A step a limb plays: accented, as usual, soft (a ghost note, or a groove hit played lightly), or nothing. */
export type LimbStep = 'accent' | 'hit' | 'soft' | null

export interface LimbLane {
  limb: LimbId
  /** What the limb plays here: the right hand's cymbal (Ride or Hi-hat), Snare, Kick, Hi-hat foot. */
  label: string
  /** The drum it plays, for its colour. */
  drum: 'ride' | 'hihat' | 'snare' | 'kick'
  /** A step per grid position of the bar, beat by beat (see `LimbLanes.steps`). */
  steps: LimbStep[]
}

export interface LimbLanes {
  /** How many grid positions each beat of the bar has: 4 for sixteenths, 3 for triplets. */
  steps: number[]
  /** The lanes of the limbs that play something in the bar, in limb order. */
  lanes: LimbLane[]
}

/**
 * The step of a bar a tick falls in, given each beat's steps (`LimbLanes.steps`): a swung eighth (6
 * on the sixteenths) is the triplet's third.
 */
export function limbStepAt(steps: readonly number[], tick: number): number {
  const beat = Math.floor(tick / TICKS_PER_BEAT)
  const within = tick % TICKS_PER_BEAT
  const before = steps.slice(0, beat).reduce((sum, n) => sum + n, 0)
  const grid = steps[beat] ?? 4
  return before + Math.floor((grid === 3 && within === 6 ? 8 : within) / (TICKS_PER_BEAT / grid))
}

/**
 * The tick of the written line each step of a bar (`LimbLanes.steps`) lies at, given the ticks its
 * notes and rests are `written` at. A swung beat is played on the triplet grid but written straight,
 * so its let lies under the written &, unless the beat is itself written as a triplet.
 */
export function limbStepTicks(steps: readonly number[], written: readonly number[], swung: boolean): number[] {
  return steps.flatMap((count, beat) => {
    const start = beat * TICKS_PER_BEAT
    const triplet = written.some((tick) => tick === start + TICKS_PER_BEAT / 3 || tick === start + (2 * TICKS_PER_BEAT) / 3)
    const apart = TICKS_PER_BEAT / (swung && count === 3 && !triplet ? 4 : count)
    return Array.from({ length: count }, (_, i) => start + i * apart)
  })
}

/** A groove hit softer than this is shown as a soft hit. */
const SOFT = 0.8

const LOUDNESS = { soft: 1, hit: 2, accent: 3 } as const

const LIMB_OF: Record<Exclude<Instrument, 'click' | DarbukaSound>, LimbId> = {
  ride: 'rightHand',
  rideBell: 'rightHand',
  hihatClosed: 'rightHand',
  snare: 'leftHand',
  kick: 'rightFoot',
  kickFeathered: 'rightFoot',
  hihatPedal: 'leftFoot',
}

const LIMBS: readonly LimbId[] = ['rightHand', 'leftHand', 'rightFoot', 'leftFoot']

/**
 * Per limb, the steps it plays in `bar` and how hard, read from the scheduled playback (the
 * exercise's line with its pattern, bass drum and hi-hat foot). The right hand plays the groove's
 * cymbal, the left hand the exercise's snare line, the right foot the kick (the line's and the bass
 * drum's), the left foot the hi-hat pedal. Each beat is on the sixteenth grid, or on the triplet
 * grid in compound time, where a note falls off the sixteenths, or where swing plays a beat's
 * eighths as triplets. Lanes that play nothing in the bar are left out.
 */
export function limbLanes(exercise: KitExercise, bar: number): LimbLanes {
  const { practice } = exercise
  const { beats, compound } = meter(exercise.timeSignature)
  const ticks = beats * TICKS_PER_BEAT
  // One bar, from its start to just before its end: no count-in, and the loop held to the bar so nothing wraps in.
  const window = (ticks - 0.5) * (60 / practice.bpm / TICKS_PER_BEAT)
  const played = { ...practice, loopRange: { first: bar, last: bar } }
  const { events } = schedule({ ...exercise, practice: played }, played, { ...DEFAULT_DEVICE_SETTINGS, countIn: false }, { bar, tick: 0 }, window)

  const hits = events.flatMap((event) =>
    event.instrument !== 'click' && !isDarbukaSound(event.instrument) && event.position.bar === bar && !event.grace && !event.secondStroke
      ? [{ limb: LIMB_OF[event.instrument], instrument: event.instrument, tick: event.position.tick, how: event.accent ? ('accent' as const) : event.ghost || (event.velocity ?? 1) < SOFT ? ('soft' as const) : ('hit' as const) }]
      : [],
  )
  const swung = swingOn(practice) && !compound
  const steps = Array.from({ length: beats }, (_, beat) => {
    const within = hits.filter((hit) => Math.floor(hit.tick / TICKS_PER_BEAT) === beat).map((hit) => hit.tick % TICKS_PER_BEAT)
    if (compound || within.some((tick) => tick % 3 !== 0)) return 3
    return swung && within.every((tick) => tick === 0 || tick === 6) ? 3 : 4
  })
  const stepOf = (tick: number) => limbStepAt(steps, tick)
  const total = steps.reduce((sum, n) => sum + n, 0)

  const lanes = LIMBS.flatMap((limb): LimbLane[] => {
    const mine = hits.filter((hit) => hit.limb === limb)
    if (mine.length === 0) return []
    const lane: LimbStep[] = Array.from({ length: total }, () => null)
    for (const hit of mine) {
      const step = stepOf(hit.tick)
      const there = lane[step]
      // Two hits on one step (the line's kick and the bass drum's): the harder shows.
      if (!there || LOUDNESS[hit.how] > LOUDNESS[there]) lane[step] = hit.how
    }
    const cymbal: 'ride' | 'hihat' = mine.some((hit) => hit.instrument === 'ride' || hit.instrument === 'rideBell') ? 'ride' : 'hihat'
    const { label, drum } =
      limb === 'rightHand'
        ? { label: cymbal === 'ride' ? 'Ride' : 'Hi-hat', drum: cymbal }
        : limb === 'leftHand'
          ? { label: 'Snare', drum: 'snare' as const }
          : limb === 'rightFoot'
            ? { label: 'Kick', drum: 'kick' as const }
            : { label: 'Hi-hat foot', drum: 'hihat' as const }
    return [{ limb, label, drum, steps: lane }]
  })
  return { steps, lanes }
}

/** A limb's row in the Limbs view, whichever bar shows: the limb, what it plays and its drum. */
export type LimbRow = Omit<LimbLane, 'steps'>

/**
 * The rows for an exercise's bars (`limbLanes` of each): every limb that plays in any of them, in
 * limb order, so no row comes or goes from bar to bar.
 */
export function limbRows(bars: readonly LimbLanes[]): LimbRow[] {
  return LIMBS.flatMap((limb) => {
    const lane = bars.flatMap((bar) => bar.lanes).find((l) => l.limb === limb)
    return lane ? [{ limb, label: lane.label, drum: lane.drum }] : []
  })
}

/** What each grid position of a beat (counted from 0) is counted as: 1 e & a, 1 trip let, or in compound time's eighths 1 la li. */
export const countLabels = (beat: number, triplet: boolean, compound: boolean): string[] =>
  compound ? [`${beat + 1}`, 'la', 'li'] : triplet ? [`${beat + 1}`, 'trip', 'let'] : [`${beat + 1}`, 'e', '&', 'a']
