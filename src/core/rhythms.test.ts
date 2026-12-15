import { describe, expect, it } from 'vitest'
import type { DarbukaExercise, DeviceSettings, EditCommand, KeyPress, PlayPosition, ScheduledEvent, TimelineEntry } from './index'
import {
  DEFAULT_DEVICE_SETTINGS,
  SCHEMA_VERSION,
  builtInAccepts,
  builtInExercises,
  clickHeard,
  commandForKey,
  duplicateExercise,
  exerciseToOpenOn,
  exportFile,
  isBuiltIn,
  isRhythm,
  isUnchangedNew,
  layerLevels,
  newDarbukaExercise,
  newExercise,
  parseImport,
  playheadAt,
  recordEvents,
  resumePosition,
  rhythmExercises,
  rhythmTip,
  schedule,
  strokeHand,
  tabListing,
  tempoPresets,
  turnAt,
  withBpm,
  withLoopRange,
} from './index'
import { rhythmBar } from './rhythms'

const off: DeviceSettings = { ...DEFAULT_DEVICE_SETTINGS, countIn: false }
const on: DeviceSettings = { ...off, callAndResponse: true }

const rhythms = rhythmExercises()
const [maqsum, baladi, saidi, malfuf] = rhythms

const run = (ex: DarbukaExercise, device: DeviceSettings, from: PlayPosition | 'start', window: number) => schedule(ex, ex.practice, device, from, window)

/** The strokes' events as `time sound noteId`. */
const strokes = (events: ScheduledEvent[]) =>
  events.filter((e) => e.kind !== 'click').map((e) => `${e.time.toFixed(3)} ${e.instrument} ${e.noteId}`)

/** Each downbeat as its bar, counted from 1 (0 for the count-in), with `?` in the response. */
const turns = (events: ScheduledEvent[]) =>
  events
    .filter((e) => e.kind === 'click' && e.position.tick === 0)
    .map((e) => `${e.position.bar + 1}${e.position.response ? '?' : ''}`)
    .join(' ')

/** What the drummer hears: a click that isn't heard and a layer at level 0 left out. */
const heard = (events: ScheduledEvent[], device: DeviceSettings) =>
  events.filter((e) => layerLevels(device)[e.kind] > 0 && (e.kind !== 'click' || clickHeard(e, device)))

/** Events with their times rounded, so sums of many windows compare with one. */
const rounded = (events: ScheduledEvent[], start = 0) => events.map((e) => ({ ...e, time: Number((start + e.time).toFixed(6)) }))

/** A saved exercise at 120 BPM, a 2/4 bar a second, from bars in the rhythms' text form. */
const saved = (...bars: string[]): DarbukaExercise => ({
  ...newDarbukaExercise({ id: 'mine', now: 1, timeSignature: '2/4' }),
  bars: bars.map((bar) => rhythmBar(bar, '2/4')),
  practice: { bpm: 120, loopRange: null },
})

describe('Malfuf at 120 BPM', () => {
  const fast = withBpm(malfuf, 120)

  it('plays Dum at 0 s, Tek at 0.375 and 0.75 s, and Dum again at 1 s', () => {
    expect(strokes(run(fast, off, 'start', 1.01).events)).toEqual([
      '0.000 dum darbuka:0:0',
      '0.375 tek darbuka:0:9',
      '0.750 tek darbuka:0:18',
      '1.000 dum darbuka:0:0',
    ])
  })

  it('waits for 2 s with Call and response on, the position moving through a bar that lights no stroke', () => {
    const { events } = run(fast, on, 'start', 2.01)
    expect(strokes(events)).toEqual(['0.000 dum darbuka:0:0', '0.375 tek darbuka:0:9', '0.750 tek darbuka:0:18', '2.000 dum darbuka:0:0'])
    const timeline = recordEvents([], events, 0)
    expect(playheadAt(timeline, 0.99)).toEqual({ position: { bar: 0, tick: 18 }, hit: { bar: 0, tick: 18 } })
    expect(playheadAt(timeline, 1)).toEqual({ position: { bar: 0, tick: 0, response: true } })
    expect(playheadAt(timeline, 1.5)).toEqual({ position: { bar: 0, tick: 12, response: true } })
    expect(playheadAt(timeline, 2)).toEqual({ position: { bar: 0, tick: 0 }, hit: { bar: 0, tick: 0 } })
  })
})

describe('the rhythms', () => {
  it('are four, in order, under fixed ids, the same from two calls', () => {
    expect(rhythms.map((r) => [r.id, r.name, r.timeSignature])).toEqual([
      ['rhythm:maqsum', 'Maqsum', '4/4'],
      ['rhythm:baladi', 'Baladi', '4/4'],
      ['rhythm:saidi', 'Saidi', '4/4'],
      ['rhythm:malfuf', 'Malfuf', '2/4'],
    ])
    expect(rhythmExercises()).toEqual(rhythms)
  })

  it.each([
    [maqsum, 'D0+2 T2+2 T6+2 D8+2 T12+2'],
    [baladi, 'D0+2 D2+2 T6+2 D8+2 T12+2'],
    [saidi, 'D0+2 T2+2 D6+2 D8+2 T12+2'],
    [malfuf, 'D0+3 T3+3 T6+2'],
  ])('$name strikes and holds its strokes where the ticket has them, and rests between', ({ bars }, attacks) => {
    expect(bars.map((bar) => bar.attacks.map((a) => `${a.stroke}${a.position}+${a.length}`).join(' '))).toEqual([attacks])
  })

  it('are ordinary exercises of this version at a Normal of 90, led by the right hand, never opened', () => {
    for (const rhythm of rhythms) {
      expect(rhythm).toMatchObject({ instrument: 'darbuka', schemaVersion: SCHEMA_VERSION, leadHand: 'R', lastOpened: 0, folderId: null, practice: { bpm: 90, loopRange: null } })
      expect(tempoPresets(rhythm.practice, []).normal).toBe(90)
      expect(isUnchangedNew(rhythm)).toBe(false)
      // Import refuses any part the app never stores, a fixture's text among them.
      expect(parseImport(JSON.stringify(exportFile([rhythm], [])))).toEqual({ ok: true, exercises: [rhythm], folders: [] })
      expect(Object.keys(rhythm.bars[0])).toEqual(['attacks'])
    }
  })

  it('each have a practice tip, which no other exercise has', () => {
    expect(rhythmTip('rhythm:maqsum')).toBe('Leave the start of beat 2 open. Come back in on the &.')
    expect(new Set(rhythms.map((r) => rhythmTip(r.id))).size).toBe(4)
    expect(rhythmTip('mine')).toBeUndefined()
  })
})

describe('reading a rhythm from text', () => {
  it('holds a stroke to the barline, and reads a silent bar', () => {
    expect(rhythmBar('.K------', '2/4')).toEqual({ attacks: [{ stroke: 'K', position: 1, length: 7 }] })
    expect(rhythmBar('........', '2/4')).toEqual({ attacks: [] })
  })

  it.each([
    ['a bar too short', 'D--T--T', 'not a bar of 2/4'],
    ['a bar too long', 'D--T--T--', 'not a bar of 2/4'],
    ['a 4/4 bar in 2/4', 'D-T-..T-D-..T-..', 'not a bar of 2/4'],
    ['nothing', '', 'not a bar of 2/4'],
    ['an unknown letter', 'D--X--T-', '"X" isn\'t a stroke'],
    ['a small letter', 'd--T--T-', '"d" isn\'t a stroke'],
    ['a space between beats', 'D-- T-T-', '" " isn\'t a stroke'],
    ['a hold first', '-D-T--T-', 'a hold with no stroke before it'],
    ['a hold after a rest', 'D.-T--T-', 'a hold with no stroke before it'],
  ])('refuses %s', (_, written, problem) => {
    expect(() => rhythmBar(written, '2/4')).toThrow(problem)
  })
})

describe('a saved exercise of Dum, Tek and Ka', () => {
  const right = saved('D-T.K---')
  const left: DarbukaExercise = { ...right, leadHand: 'L' }

  it('plays each stroke once with its own sound, on the exercise layer, straight and unaccented', () => {
    const { events } = run(right, off, 'start', 0.99)
    expect(strokes(events)).toEqual(['0.000 dum darbuka:0:0', '0.250 tek darbuka:0:6', '0.500 ka darbuka:0:12'])
    expect(events.filter((e) => e.kind !== 'click').every((e) => e.kind === 'exercise' && !e.accent)).toBe(true)
    expect(events.filter((e) => e.kind === 'click').map((e) => [e.time, e.accent])).toEqual([[0, true], [0.5, false]])
  })

  it('plays every sixteenth evenly', () => {
    expect(run(saved('DTKDTKDT'), off, 'start', 0.99).events.filter((e) => e.kind === 'exercise').map((e) => e.time)).toEqual(
      Array.from({ length: 8 }, (_, i) => i / 8),
    )
  })

  it('reads R, R, L with a right lead and L, L, R with a left', () => {
    const hands = ({ bars, leadHand }: DarbukaExercise) => bars[0].attacks.map((a) => strokeHand(a.stroke, leadHand)).join('')
    expect(hands(right)).toBe('RRL')
    expect(hands(left)).toBe('LLR')
  })

  it('sounds the same under either lead', () => {
    expect(run(left, on, 'start', 5)).toEqual(run(right, on, 'start', 5))
  })
})

describe('a darbuka exercise on the practice clock', () => {
  const four = saved('D.......', '..T.....', '....K...', 'D.....T.')
  const middle = withLoopRange(four, { first: 1, last: 2 })

  it('loops a range of two bars', () => {
    const { events } = run(middle, off, 'start', 4)
    expect(turns(events)).toBe('2 3 2 3')
    expect(strokes(events)).toEqual(['0.250 tek darbuka:1:6', '1.500 ka darbuka:2:12', '2.250 tek darbuka:1:6', '3.500 ka darbuka:2:12'])
  })

  it('answers a range of two bars with the same two', () => {
    const { events } = run(middle, on, 'start', 5)
    expect(turns(events)).toBe('2 3 2? 3? 2')
    expect(strokes(events)).toEqual(['0.250 tek darbuka:1:6', '1.500 ka darbuka:2:12', '4.250 tek darbuka:1:6'])
  })

  it('takes a new tempo from the next window, at the same place', () => {
    const first = run(saved('D--T--T-'), off, 'start', 0.3)
    const slowed = run(withBpm(saved('D--T--T-'), 60), off, first.next, 1.5)
    expect(strokes(first.events)).toEqual(['0.000 dum darbuka:0:0'])
    // From tick 8, a twelfth of a second to each tick.
    expect(first.next).toEqual({ bar: 0, tick: 8 })
    expect(strokes(slowed.events)).toEqual(['0.083 tek darbuka:0:9', '0.833 tek darbuka:0:18', '1.333 dum darbuka:0:0'])
  })

  it('counts in once, a bar of its own time signature, with nothing struck', () => {
    const { events } = run(withLoopRange(four, { first: 0, last: 0 }), { ...on, countIn: true }, 'start', 5)
    expect(turns(events)).toBe('0 1 1? 1 1?')
    expect(events.filter((e) => e.position.bar < 0).map((e) => [e.time, e.kind])).toEqual([[0, 'click'], [0.5, 'click']])
    expect(strokes(events)).toEqual(['1.000 dum darbuka:0:0', '3.000 dum darbuka:0:0'])
  })

  it.each([
    ['call', 0.3, { bar: 0, tick: 9 }],
    ['response', 1.3, { bar: 0, tick: 12, response: true }],
  ] as const)('pauses and carries on in the %s', (turn, at, position) => {
    const ex = saved('D--T--T-')
    const { events } = run(ex, on, 'start', 4)
    const timeline = recordEvents([], events, 0)
    const paused = resumePosition(timeline, at)!
    expect(paused).toEqual(position)
    expect(turnAt(paused)).toBe(turn)
    // The first sound not heard yet comes at once, and the rest as they would have.
    const resumed = timeline.find((e) => e.time > at)!.time
    expect(rounded(run(ex, on, paused, 4 - resumed).events, resumed)).toEqual(rounded(events).filter((e) => e.time >= resumed))
  })

  it('begins a fresh start with the call', () => {
    const ex = saved('D--T--T-')
    // Stopped partway through a response, a start still has nothing to carry on from.
    expect(run(ex, on, 'start', 1.4).next.response).toBe(true)
    const { events } = run(ex, on, 'start', 0.5)
    expect(events[0].position).toEqual({ bar: 0, tick: 0 })
    expect(strokes(events)).toEqual(['0.000 dum darbuka:0:0', '0.375 tek darbuka:0:9'])
  })

  it('gives the same events in many short windows as in one long one', () => {
    const ex = withBpm(middle, 97)
    const device = { ...on, countIn: true }
    const events: ScheduledEvent[] = []
    let from: PlayPosition | 'start' = 'start'
    let time = 0
    while (time < 18) {
      const result = run(ex, device, from, 0.025)
      events.push(...rounded(result.events, time))
      from = result.next
      time += result.nextTime
    }
    expect(events).toEqual(rounded(run(ex, device, 'start', time - 0.001).events))
  })

  it('keeps the position moving on every beat of a silent response, lighting no stroke', () => {
    const ex = saved('DTKDTKDT')
    const { events } = run(ex, on, { bar: 0, tick: 0, response: true }, 1)
    expect(events.map((e) => [e.time, e.kind, e.position.tick])).toEqual([[0, 'click', 0], [0.5, 'click', 12]])
    expect(heard(events, on)).toEqual([])
    const timeline: TimelineEntry[] = recordEvents([], run(ex, on, 'start', 3).events, 0)
    for (const time of [1, 1.25, 1.5, 1.99]) expect(playheadAt(timeline, time)?.hit).toBeUndefined()
    expect(playheadAt(timeline, 2)?.hit).toEqual({ bar: 0, tick: 0 })
  })

  it('gives no response with Call and response off, as while a bar is being edited', () => {
    const { events } = run(withLoopRange(four, { first: 3, last: 3 }), off, 'start', 3)
    expect(turns(events)).toBe('4 4 4')
  })

  it('leaves the other playing with Line or Click muted', () => {
    const { events } = run(saved('D--T--T-'), off, 'start', 0.99)
    const kinds = (mutes: Partial<DeviceSettings>) => heard(events, { ...off, ...mutes }).map((e) => e.kind)
    expect(kinds({ exerciseMuted: true })).toEqual(['click', 'click'])
    expect(kinds({ clickMuted: true })).toEqual(['exercise', 'exercise', 'exercise'])
  })
})

describe('a rhythm as a built-in exercise', () => {
  it('counts as one, listed under Rhythms, and a saved exercise does not', () => {
    for (const { id } of rhythms) {
      expect(isRhythm(id)).toBe(true)
      expect(isBuiltIn(id)).toBe(true)
      expect(tabListing(id)).toBe('rhythms')
    }
    expect(builtInExercises().slice(-4)).toEqual(rhythms)
    expect(isBuiltIn('rhythm:unknown')).toBe(false)
    expect(tabListing('mine')).toBe('library')
  })

  it('refuses every key that would change its music', () => {
    const ctrl = { ctrlKey: true }
    const presses: Partial<KeyPress>[] = [
      { key: 'Backspace' },
      { key: 'Delete' },
      { key: 'Enter', ...ctrl },
      { key: 'd', ...ctrl },
      { key: 'Backspace', ...ctrl },
      { key: 'v', ...ctrl },
      { key: 'z', ...ctrl },
      { key: 'z', ...ctrl, shiftKey: true },
    ]
    const none = { key: '', ctrlKey: false, shiftKey: false, altKey: false, metaKey: false }
    const commands = presses.map((press) => commandForKey({ ...none, ...press }))
    expect(commands.every((command) => command !== null)).toBe(true)
    expect(commands.some((command) => command !== null && builtInAccepts(maqsum.id, command))).toBe(false)
  })

  it('takes a change of Lead hand alone, as a rudiment does', () => {
    const settings = (change: Extract<EditCommand, { type: 'setExerciseSettings' }>['settings']) => builtInAccepts(maqsum.id, { type: 'setExerciseSettings', settings: change })
    expect(settings({ leadHand: 'L' })).toBe(true)
    expect(settings({ sticking: 'natural' })).toBe(false)
    expect(settings({ leadHand: 'L', sticking: 'natural' })).toBe(false)
    expect(builtInAccepts(maqsum.id, { type: 'setTimeSignature', timeSignature: '2/4' })).toBe(false)
  })

  it('copies to the Library with its strokes and its settings as they are now', () => {
    const now: DarbukaExercise = { ...withLoopRange(withBpm(malfuf, 72), { first: 0, last: 0 }), leadHand: 'L' }
    const copy = duplicateExercise(now, { id: 'mine', now: 5 })
    expect(copy).toEqual({ ...now, id: 'mine', name: 'Malfuf', lastOpened: 5, folderId: null })
    expect(copy.practice).toEqual({ bpm: 72, normalBpm: 90, loopRange: { first: 0, last: 0 } })
    expect(isBuiltIn(copy.id)).toBe(false)
    expect('cleanRuns' in copy).toBe(false)
  })

  it('opens again as it was written when it was the one last open on the darbuka', () => {
    expect(exerciseToOpenOn('darbuka', [], 'rhythm:malfuf')).toEqual(malfuf)
    expect(exerciseToOpenOn('drum-kit', [newExercise({ id: 'kit', now: 1 })], 'rhythm:malfuf')).toMatchObject({ id: 'kit' })
  })
})
