import type { KitExercise } from './model'
import { TICKS_PER_BEAT, barTicks } from './model'
import { beatViews, slotTicks } from './speller'

/** A mark on a pattern strip: one struck snare note, from where it's struck for as long as it's held. */
export interface StripMark {
  /** The bar, from 0, of the bars shown. */
  bar: number
  /** Where in the bar it's struck, in ticks. */
  start: number
  /** How long it sounds, in ticks, to the end of its bar at most. */
  length: number
  /** What's struck: the snare on the drum kit (kicks are left out, so the strip stays readable). */
  kind: 'snare'
}

/** An exercise's rhythm at a glance, for the library's rows and cards. */
export interface PatternStrip {
  /** How many bars it shows: the exercise's, up to the most asked for. */
  bars: number
  /** How long each bar lasts, in ticks. */
  barTicks: number
  marks: StripMark[]
}

/**
 * The marks for an exercise's pattern strip (ticket 16): one per struck snare note, on its grid
 * position and as long as it's held, over the first `maxBars` bars, so a library row and a phone
 * card draw from one source at their own sizes. A note tied in over a barline is the bar before's,
 * so the bar it's tied into shows no new mark for it.
 */
export function patternStrip(exercise: KitExercise, maxBars = 4): PatternStrip {
  const views = beatViews(exercise.bars).slice(0, maxBars)
  const beats = views[0]?.length ?? 0
  const marks: StripMark[] = []
  views.forEach((bar, b) => {
    const positions = bar.flatMap((view, beat) =>
      view.snare.positions.map((shown, i) => {
        const ticks = view.snare.positions.length === 3 ? slotTicks(true) : slotTicks(view.triplet)
        return { shown, tick: beat * TICKS_PER_BEAT + ticks[i] }
      }),
    )
    positions.forEach(({ shown, tick }, i) => {
      if (shown !== 'hit') return
      let end = i + 1
      while (positions[end]?.shown === 'hold') end++
      const until = positions[end]?.tick ?? barTicks(beats)
      marks.push({ bar: b, start: tick, length: until - tick, kind: 'snare' })
    })
  })
  return { bars: views.length, barTicks: barTicks(beats), marks }
}
