import { describe, expect, it } from 'vitest'
import type { DarbukaAttack, DarbukaExercise, DarbukaTimeSignature, StaffBar, StaffChord, StaffEvent } from './index'
import {
  DEFAULT_DEVICE_SETTINGS,
  TICKS_PER_SIXTEENTH,
  darbukaBarLength,
  darbukaParts,
  itemTicks,
  newDarbukaExercise,
  patternStrip,
  rhythmExercises,
  schedule,
} from './index'
import { rhythmBar } from './rhythms'

const [maqsum, baladi, saidi, malfuf] = rhythmExercises()

/** A saved exercise from bars in the rhythms' text form. */
const saved = (timeSignature: DarbukaTimeSignature, ...bars: string[]): DarbukaExercise => ({
  ...newDarbukaExercise({ id: 'mine', now: 1, timeSignature }),
  bars: bars.map((bar) => rhythmBar(bar, timeSignature)),
})

/** A 4/4 exercise of one bar with one attack. */
const oneStroke = (attack: DarbukaAttack): DarbukaExercise => ({ ...newDarbukaExercise({ id: 'mine', now: 1, timeSignature: '4/4' }), bars: [{ attacks: [attack] }] })

const chords = (bar: StaffBar) => bar.hands.filter((e): e is StaffChord => e.kind === 'chord')
const struck = (bar: StaffBar) => chords(bar).filter((e) => !e.notes[0].tied)

const VALUE: Record<StaffEvent['duration'], string> = { quarter: 'q', eighth: '8', sixteenth: '16' }

/** A bar as written: `D8` a stroke, `~8` its tied continuation, `r8` a rest, `.` a dot. */
const written = (bar: StaffBar) =>
  bar.hands
    .map((e) => `${e.kind === 'chord' ? (e.notes[0].stroke ?? '~') : e.kind === 'rest' ? 'r' : '?'}${VALUE[e.duration]}${e.dotted ? '.' : ''}`)
    .join(' ')

/** Every note id the schedule strikes in one pass, in order, the click left out. */
const scheduledIds = (exercise: DarbukaExercise) => {
  const beats = (exercise.bars.length * darbukaBarLength(exercise.timeSignature)) / 4
  const pass = (beats * 60) / exercise.practice.bpm
  const { events } = schedule(exercise, exercise.practice, { ...DEFAULT_DEVICE_SETTINGS, countIn: false }, 'start', pass - 0.001)
  return events.filter((e) => e.kind === 'exercise').map((e) => e.noteId)
}
const printedIds = (parts: StaffBar[]) => parts.flatMap((bar) => struck(bar).map((e) => e.notes[0].noteId))

describe('Malfuf on one line', () => {
  it('prints D, T and T at ticks 0, 9 and 18, the middle one tied over the beat, and marks the same three on its strip', () => {
    const [bar, ...more] = darbukaParts(malfuf)
    expect(more).toEqual([])
    expect(written(bar)).toBe('D8. T16 ~8 T8')
    expect(struck(bar).map((e) => [e.start, e.notes[0].stroke])).toEqual([
      [0, 'D'],
      [9, 'T'],
      [18, 'T'],
    ])
    const strip = patternStrip(malfuf)
    expect(strip).toMatchObject({ bars: 1, barTicks: 24 })
    expect(strip.marks).toEqual([
      { bar: 0, start: 0, length: 9, kind: 'D' },
      { bar: 0, start: 9, length: 9, kind: 'T' },
      { bar: 0, start: 18, length: 6, kind: 'T' },
    ])
  })
})

describe('darbukaParts', () => {
  it.each([
    [maqsum, 'D8 T8 r8 T8 D8 r8 T8 r8'],
    [baladi, 'D8 D8 r8 T8 D8 r8 T8 r8'],
    [saidi, 'D8 T8 r8 D8 D8 r8 T8 r8'],
    [malfuf, 'D8. T16 ~8 T8'],
  ])('writes $name', (rhythm, bar) => {
    expect(darbukaParts(rhythm).map(written)).toEqual([bar])
  })

  it('is one line with no feet, every note on the same line', () => {
    const parts = darbukaParts(saved('4/4', 'D-K-TTKKD---..K-', '................'))
    for (const bar of parts) {
      expect(bar.feet).toEqual([])
      for (const { notes } of chords(bar)) expect(notes).toEqual([expect.objectContaining({ drum: 'darbuka', key: 'b/4', notehead: 'normal' })])
    }
  })

  it('rests through a silent bar, a rest a beat', () => {
    expect(darbukaParts(saved('4/4', '................')).map(written)).toEqual(['rq rq rq rq'])
    expect(darbukaParts(saved('2/4', '........')).map(written)).toEqual(['rq rq'])
  })

  it('writes a dense bar of sixteenths', () => {
    expect(darbukaParts(saved('4/4', 'DKTKDKTKDKTKDKTK')).map(written)).toEqual([Array(4).fill('D16 K16 T16 K16').join(' ')])
  })

  it('ties a stroke at each beat it is held over', () => {
    expect(darbukaParts(saved('2/4', 'D-----K-')).map(written)).toEqual(['Dq ~8 K8'])
    expect(darbukaParts(saved('4/4', '..T-------------')).map(written)).toEqual(['r8 T8 ~q ~q ~q'])
    expect(darbukaParts(saved('4/4', 'K---------------')).map(written)).toEqual(['Kq ~q ~q ~q'])
  })

  it('gives a continuation its stroke’s id, with no caption and nothing struck', () => {
    const [first, held] = chords(darbukaParts(saved('2/4', '...K--..'))[0])
    expect(first).toMatchObject({ start: 9, strikes: [9], notes: [{ stroke: 'K', tied: false, noteId: 'darbuka:0:9' }] })
    expect(held).toMatchObject({ start: 12, strikes: [], notes: [{ tied: true, noteId: 'darbuka:0:9' }] })
    expect(held.notes[0].stroke).toBeUndefined()
  })

  it('fills the bar whatever the start and length of a stroke, and captions it once', () => {
    for (let position = 0; position < 16; position++) {
      for (let length = 1; length <= 16 - position; length++) {
        const [bar] = darbukaParts(oneStroke({ stroke: 'T', position, length }))
        let tick = 0
        for (const event of bar.hands) {
          expect(event.start).toBe(tick)
          tick += itemTicks(event)
          // No value crosses a beat, so every beam and beat share an edge.
          expect(Math.floor((tick - 1) / 12)).toBe(Math.floor(event.start / 12))
        }
        expect(tick).toBe(48)
        expect(chords(bar).reduce((held, e) => held + itemTicks(e), 0)).toBe(length * TICKS_PER_SIXTEENTH)
        expect(chords(bar).filter((e) => e.notes[0].stroke)).toHaveLength(1)
        expect(struck(bar)).toEqual([expect.objectContaining({ start: position * TICKS_PER_SIXTEENTH, strikes: [position * TICKS_PER_SIXTEENTH] })])
      }
    }
  })

  it('prints the ids the schedule plays, bar by bar', () => {
    const several = saved('2/4', 'D--T--T-', '........', 'DKTKDKTK', '.K------')
    expect(printedIds(darbukaParts(several))).toEqual([
      ...['0:0', '0:9', '0:18'].map((at) => `darbuka:${at}`),
      ...[0, 3, 6, 9, 12, 15, 18, 21].map((tick) => `darbuka:2:${tick}`),
      'darbuka:3:3',
    ])
    for (const exercise of [...rhythmExercises(), several]) expect(printedIds(darbukaParts(exercise))).toEqual(scheduledIds(exercise))
  })

  it('prints the same for either lead hand', () => {
    for (const rhythm of rhythmExercises()) expect(darbukaParts({ ...rhythm, leadHand: 'L' })).toEqual(darbukaParts(rhythm))
  })
})
