// A darbuka exercise as the notation writes it: one line, stems up, in the same staff bars as the
// drum kit's parts, so both are drawn the same way. Derived from the attacks, like the schedule.

import type { DarbukaExercise } from './model'
import { TICKS_PER_SIXTEENTH, barTicks, meter, noteId } from './model'
import type { StaffBar, StaffEvent } from './staffParts'
import { spellSpan } from './speller'

/** The staff's middle line, the only one drawn. */
const LINE_KEY = 'b/4'

/**
 * Each bar's strokes and the rests between them, filling the bar, with nothing for the feet. A
 * stroke is written for as long as it's held, tied at each beat it's held over, so every value stays
 * inside its beat. It's captioned and struck once: a tied continuation only has its stroke's note id.
 */
export function darbukaParts({ bars, timeSignature }: DarbukaExercise): StaffBar[] {
  const ticksPerBar = barTicks(meter(timeSignature).beats)
  return bars.map(({ attacks }, bar) => {
    const hands: StaffEvent[] = []
    let tick = 0
    const restUntil = (end: number) => {
      for (const { start, value } of spellSpan(tick, end, false, [], ticksPerBar)) hands.push({ kind: 'rest', start, ...value })
    }
    for (const { stroke, position, length } of attacks) {
      const struck = position * TICKS_PER_SIXTEENTH
      const end = struck + length * TICKS_PER_SIXTEENTH
      restUntil(struck)
      for (const { start, value } of spellSpan(struck, end, true, [], ticksPerBar, true)) {
        const tied = start > struck
        hands.push({
          kind: 'chord',
          start,
          ...value,
          notes: [{ drum: 'darbuka', key: LINE_KEY, notehead: 'normal', noteId: noteId('darbuka', bar, struck), ...(tied ? {} : { stroke }), tied }],
          strikes: tied ? [] : [struck],
        })
      }
      tick = end
    }
    restUntil(ticksPerBar)
    return { hands, feet: [] }
  })
}
