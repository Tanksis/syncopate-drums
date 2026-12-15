// The four darbuka rhythms, built into the app and never stored, read-only like the examples (ADR
// 0008): simple teaching versions, which players vary and fill.

import type { DarbukaBar, DarbukaExercise, DarbukaTimeSignature } from './model'
import { DARBUKA_STROKES, darbukaBarLength, newDarbukaExercise } from './model'

/** One rhythm as written here; everything else is a new exercise's default, the lead hand R among it. */
interface Rhythm {
  id: string
  name: string
  timeSignature: DarbukaTimeSignature
  /** Its one bar, as `rhythmBar` reads it. */
  bar: string
  /** What to listen for or count, in a line or two. */
  tip: string
}

/** Starts every rhythm's id, so it can never match a stored exercise's UUID. */
const RHYTHM_PREFIX = 'rhythm:'

/** Every rhythm's Normal tempo. */
const RHYTHM_BPM = 90

const RHYTHMS: readonly Rhythm[] = [
  {
    id: `${RHYTHM_PREFIX}maqsum`,
    name: 'Maqsum',
    timeSignature: '4/4',
    bar: 'D-T-..T-D-..T-..',
    tip: 'Leave the start of beat 2 open. Come back in on the &.',
  },
  {
    id: `${RHYTHM_PREFIX}baladi`,
    name: 'Baladi',
    timeSignature: '4/4',
    bar: 'D-D-..T-D-..T-..',
    tip: 'Play two Dums to open the bar. Keep the second one as steady as the first.',
  },
  {
    id: `${RHYTHM_PREFIX}saidi`,
    name: 'Saidi',
    timeSignature: '4/4',
    bar: 'D-T-..D-D-..T-..',
    tip: 'Land two Dums across the middle of the bar, on the & of 2 and on 3.',
  },
  {
    id: `${RHYTHM_PREFIX}malfuf`,
    name: 'Malfuf',
    timeSignature: '2/4',
    bar: 'D--T--T-',
    tip: 'Count eight sixteenths in groups of three, three and two. Play the start of each group.',
  },
]

/** The rhythms as exercises, in order, under their fixed ids and never opened; every call gives an equal set. */
export function rhythmExercises(): DarbukaExercise[] {
  return RHYTHMS.map(({ id, name, timeSignature, bar }) => {
    const base = newDarbukaExercise({ id, now: 0, timeSignature })
    return { ...base, name, bars: [rhythmBar(bar, timeSignature)], practice: { ...base.practice, bpm: RHYTHM_BPM } }
  })
}

/** Whether an id is one of the rhythms', rather than a stored exercise's or another built-in's. */
export function isRhythm(id: string): boolean {
  return RHYTHMS.some((r) => r.id === id)
}

/** A rhythm's practice tip, by its id; none for any other exercise. */
export function rhythmTip(id: string): string | undefined {
  return RHYTHMS.find((r) => r.id === id)?.tip
}

/**
 * The bar a line of text writes, a character per sixteenth: a stroke's letter strikes it, `-` holds
 * the stroke before for one more and `.` rests. Throws for a line that isn't a whole bar of those.
 */
export function rhythmBar(written: string, timeSignature: DarbukaTimeSignature): DarbukaBar {
  const unreadable = (problem: string) => new Error(`Unreadable rhythm "${written}": ${problem}`)
  if (written.length !== darbukaBarLength(timeSignature)) throw unreadable(`not a bar of ${timeSignature}`)
  const attacks: DarbukaBar['attacks'] = []
  for (let position = 0; position < written.length; position++) {
    const mark = written[position]
    const stroke = DARBUKA_STROKES.find((s) => s === mark)
    if (stroke) attacks.push({ stroke, position, length: 1 })
    else if (mark === '-') {
      const last = attacks.at(-1)
      if (!last || last.position + last.length !== position) throw unreadable('a hold with no stroke before it')
      last.length++
    } else if (mark !== '.') throw unreadable(`"${mark}" isn't a stroke, a hold or a rest`)
  }
  return { attacks }
}
