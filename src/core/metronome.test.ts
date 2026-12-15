import { describe, expect, it } from 'vitest'
import type { MetronomeSettings, ScheduledEvent } from './index'
import { DEFAULT_DEVICE_SETTINGS, DEFAULT_METRONOME_SETTINGS, CLICK_SHORTCUTS, clickPatternName, clickSyllables, clicksFromSubdivision, cycleClickLevel, deviceSettingsFrom, cycleLevel, dialBpm, dialTurn, metronomeBeat, metronomeClickGain, metronomeSchedule, tapTempo, tempoName, wheelSteps, playheadAt, recordEvents, withTimeSignature } from './index'

const at120: MetronomeSettings = { ...DEFAULT_METRONOME_SETTINGS, bpm: 120, levels: ['accent', 'normal', 'normal', 'normal'] }

/** Each event as its time, level and bar:tick, for comparing against a worked example. */
const heard = (events: ScheduledEvent[]) => events.map((e) => [e.time, e.level, `${e.position.bar}:${e.position.tick}`])

describe('metronome defaults', () => {
  it('are 92 BPM in 4/4, beat 1 accented and the rest soft, quarters, on the beep the Practice screen clicks with', () => {
    expect(DEFAULT_METRONOME_SETTINGS).toMatchObject({
      bpm: 92,
      beats: 4,
      noteValue: 4,
      levels: ['accent', 'soft', 'soft', 'soft'],
      clicks: 1,
      clickLevels: [],
      sound: 'beep',
    })
  })
})

describe('cycleLevel', () => {
  it('goes Accent, Normal, Soft, Off and back to Accent', () => {
    expect(cycleLevel('accent')).toBe('normal')
    expect(cycleLevel('normal')).toBe('soft')
    expect(cycleLevel('soft')).toBe('off')
    expect(cycleLevel('off')).toBe('accent')
  })
})

describe('withTimeSignature', () => {
  it('resets the blocks to beat 1 accented and the rest soft', () => {
    const edited = { ...DEFAULT_METRONOME_SETTINGS, levels: ['off', 'accent', 'normal', 'normal'] as const }
    const six = withTimeSignature({ ...edited, levels: [...edited.levels] }, 6, 8)
    expect(six.beats).toBe(6)
    expect(six.noteValue).toBe(8)
    expect(six.levels).toEqual(['accent', 'soft', 'soft', 'soft', 'soft', 'soft'])
  })

  it('keeps the other settings', () => {
    const fast: MetronomeSettings = { ...DEFAULT_METRONOME_SETTINGS, bpm: 160, clicks: 3, clickLevels: ['soft', 'off'] }
    expect(withTimeSignature(fast, 3, 4)).toMatchObject({ bpm: 160, clicks: 3, clickLevels: ['soft', 'off'], levels: ['accent', 'soft', 'soft'] })
  })
})

describe('metronomeSchedule', () => {
  it('clicks once per beat at the BPM, beat 1 accented', () => {
    const { events, next, nextTime } = metronomeSchedule(at120, 'start', 2)
    expect(heard(events)).toEqual([
      [0, 'accent', '0:0'],
      [0.5, 'normal', '0:12'],
      [1, 'normal', '0:24'],
      [1.5, 'normal', '0:36'],
    ])
    expect(events.every((e) => e.kind === 'click' && e.instrument === 'click')).toBe(true)
    expect(events.map((e) => e.accent)).toEqual([true, false, false, false])
    expect(next).toEqual({ bar: 1, tick: 0 })
    expect(nextTime).toBe(2)
  })

  it('loops over bars forever', () => {
    const { events } = metronomeSchedule({ ...at120, beats: 2, levels: ['accent', 'normal'] }, { bar: 41, tick: 0 }, 2)
    expect(heard(events)).toEqual([
      [0, 'accent', '41:0'],
      [0.5, 'normal', '41:12'],
      [1, 'accent', '42:0'],
      [1.5, 'normal', '42:12'],
    ])
  })

  it('keeps a beat at 60 / BPM in 6/8, with six blocks to a bar', () => {
    const six = withTimeSignature(at120, 6, 8)
    const { events, next } = metronomeSchedule(six, 'start', 3)
    expect(events.map((e) => e.time)).toEqual([0, 0.5, 1, 1.5, 2, 2.5])
    expect(next).toEqual({ bar: 1, tick: 0 })
  })

  it('accents the start of each bar of 7/8', () => {
    const seven = withTimeSignature({ ...DEFAULT_METRONOME_SETTINGS, bpm: 240 }, 7, 8)
    const { events } = metronomeSchedule(seven, 'start', 3.5)
    expect(events.map((e) => e.time)).toEqual([0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25])
    expect(events.filter((e) => e.level === 'accent').map((e) => e.time)).toEqual([0, 1.75])
  })

  it('gives each beat its block level, Off included', () => {
    const levels: MetronomeSettings['levels'] = ['soft', 'off', 'accent', 'normal']
    const { events } = metronomeSchedule({ ...at120, levels }, 'start', 2)
    expect(events.map((e) => e.level)).toEqual(['soft', 'off', 'accent', 'normal'])
    expect(events.map((e) => e.accent)).toEqual([false, false, true, false])
  })

  it('carries on from where a window that splits a beat stopped', () => {
    const first = metronomeSchedule(at120, 'start', 0.7)
    expect(heard(first.events)).toEqual([
      [0, 'accent', '0:0'],
      [0.5, 'normal', '0:12'],
    ])
    const second = metronomeSchedule(at120, first.next, 1)
    const times = second.events.map((e) => first.nextTime + e.time)
    expect(times.map((t) => Math.round(t * 1000) / 1000)).toEqual([1, 1.5])
    expect(second.events.map((e) => e.position)).toEqual([
      { bar: 0, tick: 24 },
      { bar: 0, tick: 36 },
    ])
  })

  it('applies a new BPM from the position it is given', () => {
    const { events } = metronomeSchedule({ ...at120, bpm: 60 }, { bar: 0, tick: 12 }, 2)
    expect(heard(events)).toEqual([
      [0, 'normal', '0:12'],
      [1, 'normal', '0:24'],
    ])
  })

  it('starts the next bar when the time signature shrank under the position', () => {
    const three = withTimeSignature(at120, 3, 4)
    const { events } = metronomeSchedule(three, { bar: 5, tick: 36 }, 0.5)
    expect(heard(events)).toEqual([[0, 'accent', '6:0']])
  })
})

describe('clicks per beat', () => {
  /** One beat at 60 BPM: each click's time and level. */
  const oneBeat = (clicks: MetronomeSettings['clicks'], clickLevels: MetronomeSettings['clickLevels']) =>
    metronomeSchedule({ ...DEFAULT_METRONOME_SETTINGS, bpm: 60, clicks, clickLevels }, 'start', 1).events.map((e) => [
      Math.round(e.time * 1000) / 1000,
      e.level,
    ])

  it('click the beat and then each click evenly between, a Soft one as the old subdivision click', () => {
    expect(oneBeat(1, [])).toEqual([[0, 'accent']])
    expect(oneBeat(2, ['soft'])).toEqual([[0, 'accent'], [0.5, 'subdivision']])
    expect(oneBeat(3, ['soft', 'normal'])).toEqual([[0, 'accent'], [0.333, 'subdivision'], [0.667, 'normal']])
    expect(oneBeat(6, ['soft', 'soft', 'soft', 'soft', 'soft']).map(([t]) => t)).toEqual([0, 0.167, 0.333, 0.5, 0.667, 0.833])
  })

  it('schedule an Off click silent, so it keeps its place', () => {
    expect(oneBeat(4, ['off', 'off', 'soft'])).toEqual([[0, 'accent'], [0.25, 'off'], [0.5, 'off'], [0.75, 'subdivision']])
    expect(metronomeClickGain('off', DEFAULT_METRONOME_SETTINGS)).toBe(0)
  })

  it('cycle a click Soft, Normal, Off', () => {
    expect([cycleClickLevel('soft'), cycleClickLevel('normal'), cycleClickLevel('off')]).toEqual(['normal', 'off', 'soft'])
  })

  it('count each click with its syllable', () => {
    expect(clickSyllables(4, 2)).toEqual(['2', 'e', '&', 'a'])
    expect(clickSyllables(3)).toEqual(['1', 'trip', 'let'])
    expect(clickSyllables(2)).toEqual(['1', '&'])
  })

  it.each([
    ['xxx', 'sixteenth notes'],
    ['xx.', 'two sixteenths and an eighth'],
    ['x.x', 'sixteenth, eighth, sixteenth'],
    ['x..', undefined],
    ['.xx', 'the gallop: eighth and two sixteenths'],
    ['.x.', 'eighth notes'],
    ['..x', 'dotted eighth and sixteenth'],
    ['...', 'quarter notes'],
  ] as const)('name every 4-click pattern: 1 then %s', (marks, name) => {
    const levels = [...marks].map((m): 'soft' | 'off' => (m === 'x' ? 'soft' : 'off'))
    expect(clickPatternName(4, levels)).toBe(name)
  })

  it('name the shuffle, triplets and sextuplets, and a Normal click as sounding', () => {
    expect(clickPatternName(3, ['off', 'soft'])).toBe('the shuffle')
    expect(clickPatternName(3, ['normal', 'soft'])).toBe('triplets')
    expect(clickPatternName(6, ['soft', 'soft', 'soft', 'soft', 'soft'])).toBe('sextuplets')
    expect(clickPatternName(4, ['soft'])).toBeUndefined()
  })

  it('offer the shortcuts in order, each named for its rhythm', () => {
    expect(CLICK_SHORTCUTS.map((c) => c.name)).toEqual(['Quarters', 'Eighths', 'Triplets', 'Shuffle', 'Sixteenths', 'Dotted', 'Gallop', 'Sextuplets'])
    for (const { clicks, clickLevels } of CLICK_SHORTCUTS) expect(clickPatternName(clicks, clickLevels)).toBeDefined()
  })

  it.each([
    ['quarter', 1, []],
    ['eighths', 2, ['soft']],
    ['offbeatEighth', 2, ['soft']],
    ['dottedEighth', 4, ['off', 'off', 'soft']],
    ['triplet', 3, ['soft', 'soft']],
    ['tripletFirstRest', 3, ['soft', 'soft']],
    ['tripletMiddleRest', 3, ['off', 'soft']],
    ['tripletLastRest', 3, ['soft', 'off']],
    ['sixteenths', 4, ['soft', 'soft', 'soft']],
    ['eighthTwoSixteenths', 4, ['off', 'soft', 'soft']],
    ['twoSixteenthsEighth', 4, ['soft', 'soft', 'off']],
    ['sixteenthEighthSixteenth', 4, ['soft', 'off', 'soft']],
  ] as const)('read an old stored %s as the clicks it played', (id, clicks, clickLevels) => {
    expect(clicksFromSubdivision(id)).toEqual({ clicks, clickLevels })
    expect(deviceSettingsFrom({ metronome: { subdivision: id } }).metronome).toMatchObject({ clicks, clickLevels })
  })

  it('click on every beat of the bar, an Off beat included', () => {
    const levels: MetronomeSettings['levels'] = ['accent', 'off']
    const { events } = metronomeSchedule({ ...at120, beats: 2, levels, clicks: 2, clickLevels: ['soft'] }, 'start', 1)
    expect(heard(events)).toEqual([
      [0, 'accent', '0:0'],
      [0.25, 'subdivision', '0:6'],
      [0.5, 'off', '0:12'],
      [0.75, 'subdivision', '0:18'],
    ])
    expect(events.every((e) => !e.accent || e.level === 'accent')).toBe(true)
  })
})

describe('tapTempo', () => {
  it('needs two taps', () => {
    expect(tapTempo([])).toBeUndefined()
    expect(tapTempo([1000])).toBeUndefined()
  })

  it('reads the BPM from the gap between taps, in milliseconds', () => {
    expect(tapTempo([1000, 1500])).toBe(120)
    expect(tapTempo([0, 600, 1200])).toBe(100)
  })

  it('averages the last four gaps at most', () => {
    // A slow first gap, then four at 500 ms.
    expect(tapTempo([0, 1000, 1500, 2000, 2500, 3000])).toBe(120)
    // Gaps of 400, 500, 600 and 500 ms average 500.
    expect(tapTempo([0, 400, 900, 1500, 2000])).toBe(120)
  })

  it('restarts after a gap over 2 seconds', () => {
    expect(tapTempo([0, 500, 2600])).toBeUndefined()
    expect(tapTempo([0, 500, 2600, 3100])).toBe(120)
  })

  it('keeps the BPM in the metronome range, as a whole number', () => {
    expect(tapTempo([0, 100])).toBe(300)
    expect(tapTempo([0, 700])).toBe(86)
  })
})

describe('tempoName', () => {
  it.each([
    [20, 'Largo'],
    [59, 'Largo'],
    [60, 'Adagio'],
    [75, 'Adagio'],
    [76, 'Andante'],
    [107, 'Andante'],
    [108, 'Moderato'],
    [119, 'Moderato'],
    [120, 'Allegro'],
    [167, 'Allegro'],
    [168, 'Presto'],
    [300, 'Presto'],
  ])('calls %i BPM %s', (bpm, name) => {
    expect(tempoName(bpm)).toBe(name)
  })
})

describe('wheelSteps', () => {
  it('moves one BPM for each notch of a mouse wheel, faster scrolling up', () => {
    expect(wheelSteps(0, -100)).toEqual({ steps: 1, pending: 0 })
    expect(wheelSteps(0, 100)).toEqual({ steps: -1, pending: 0 })
    expect(wheelSteps(0, 53)).toEqual({ steps: -1, pending: 0 })
    expect(wheelSteps(0, -300)).toEqual({ steps: 1, pending: 0 })
  })

  it("gathers a trackpad's small scrolls until they make a BPM, keeping the rest", () => {
    expect(wheelSteps(0, -10)).toEqual({ steps: 0, pending: -10 })
    expect(wheelSteps(-35, -10)).toEqual({ steps: 1, pending: -5 })
    expect(wheelSteps(30, 45)).toEqual({ steps: -1, pending: 35 })
  })

  it('starts the gathering again when the scroll turns back', () => {
    expect(wheelSteps(-30, 10)).toEqual({ steps: 0, pending: 10 })
  })

  it('drops what was gathered on a notch', () => {
    expect(wheelSteps(-30, 100)).toEqual({ steps: -1, pending: 0 })
  })
})

describe('stored device settings', () => {
  it('open on Practice with the default metronome when none is stored', () => {
    expect(deviceSettingsFrom({ countIn: false })).toMatchObject({ screen: 'practice', metronome: DEFAULT_METRONOME_SETTINGS })
  })

  it('keep the screen last used', () => {
    expect(deviceSettingsFrom({ screen: 'metronome' }).screen).toBe('metronome')
    expect(deviceSettingsFrom({ screen: 'tuner' }).screen).toBe('practice')
  })

  it('keep a stored metronome', () => {
    const metronome: MetronomeSettings = {
      ...DEFAULT_METRONOME_SETTINGS,
      gap: true,
      barsOn: 2,
      barsOff: 3,
      bpm: 140,
      beats: 7,
      noteValue: 8,
      levels: ['accent', 'normal', 'soft', 'off', 'accent', 'normal', 'normal'],
      clicks: 3,
      clickLevels: ['off', 'normal'],
      sound: 'woodBlock',
      visual: 'flash',
      flashOn: 'everyBeat',
      volume: 0.8,
    }
    expect(deviceSettingsFrom({ metronome }).metronome).toEqual(metronome)
  })

  it('fill in metronome settings added since it was stored', () => {
    expect(deviceSettingsFrom({ metronome: { bpm: 70 } }).metronome).toEqual({ ...DEFAULT_METRONOME_SETTINGS, bpm: 70 })
  })

  it('fall back to the default sound or clicks for ones the app does not have', () => {
    expect(deviceSettingsFrom({ metronome: { sound: 'gong', subdivision: 'quintuplet' } }).metronome).toMatchObject({ sound: 'beep', clicks: 1, clickLevels: [] })
    expect(deviceSettingsFrom({ metronome: { clicks: 5 } }).metronome).toMatchObject({ clicks: 1, clickLevels: [] })
  })

  it('show the beat with the bounce unless another visual is kept', () => {
    expect(DEFAULT_METRONOME_SETTINGS).toMatchObject({ visual: 'bounce', flashOn: 'beatOne' })
    expect(deviceSettingsFrom({ metronome: { visual: 'ring' } }).metronome.visual).toBe('ring')
    expect(deviceSettingsFrom({ metronome: { visual: 'strobe', flashOn: 'often' } }).metronome).toMatchObject({ visual: 'bounce', flashOn: 'beatOne' })
  })

  it('pad or cut the stored click levels to the clicks', () => {
    expect(deviceSettingsFrom({ metronome: { clicks: 4, clickLevels: ['off'] } }).metronome.clickLevels).toEqual(['off', 'soft', 'soft'])
    expect(deviceSettingsFrom({ metronome: { clicks: 2, clickLevels: ['normal', 'off', 'off'] } }).metronome.clickLevels).toEqual(['normal'])
  })

  it('fall back to the beep for a sound since taken out', () => {
    for (const sound of ['cowbell', 'hihat', 'rideBell'])
      expect(deviceSettingsFrom({ metronome: { sound } }).metronome.sound).toBe('beep')
  })

  it('pad the levels with Soft, or cut them, to the beats', () => {
    expect(deviceSettingsFrom({ metronome: { beats: 5, levels: ['normal', 'off'] } }).metronome.levels).toEqual([
      'normal',
      'off',
      'soft',
      'soft',
      'soft',
    ])
    expect(deviceSettingsFrom({ metronome: { beats: 2, levels: ['soft', 'off', 'accent'] } }).metronome.levels).toEqual(['soft', 'off'])
  })

  it('reset the levels for the beats when they are not a list of levels', () => {
    expect(deviceSettingsFrom({ metronome: { beats: 3, levels: 'loud' } }).metronome.levels).toEqual(['accent', 'soft', 'soft'])
    expect(deviceSettingsFrom({ metronome: { levels: ['accent', 'loud', 'off', 'normal'] } }).metronome.levels).toEqual([
      'accent',
      'soft',
      'off',
      'normal',
    ])
  })

  it('keep the old levels of a metronome stored before the defaults changed', () => {
    const levels = ['accent', 'normal', 'normal', 'normal']
    expect(deviceSettingsFrom({ metronome: { levels } }).metronome.levels).toEqual(levels)
  })

  it('keep the BPM, beats, note value and volume in range', () => {
    const stored = { bpm: 500, beats: 40, noteValue: 3, volume: 9 }
    expect(deviceSettingsFrom({ metronome: stored }).metronome).toMatchObject({ bpm: 300, beats: 4, noteValue: 4, volume: 1.5 })
    expect(deviceSettingsFrom({ metronome: { volume: -1 } }).metronome.volume).toBe(0)
    expect(deviceSettingsFrom({ metronome: { bpm: 'fast', beats: 2.5 } }).metronome).toMatchObject({ bpm: 92, beats: 4 })
  })

  it('take the beats volume of a metronome stored with two volumes', () => {
    const { metronome } = deviceSettingsFrom({ metronome: { beatVolume: 0.7, subdivisionVolume: 0.2 } })
    expect(metronome.volume).toBe(0.7)
    expect(metronome).not.toHaveProperty('beatVolume')
    expect(metronome).not.toHaveProperty('subdivisionVolume')
  })

  it('use the default metronome when the stored one is not an object', () => {
    expect(deviceSettingsFrom({ metronome: 'loud' }).metronome).toEqual(DEFAULT_DEVICE_SETTINGS.metronome)
  })
})

describe('metronomeClickGain', () => {
  const gain = (level: Parameters<typeof metronomeClickGain>[0], settings: Partial<MetronomeSettings> = {}) =>
    metronomeClickGain(level, { ...DEFAULT_METRONOME_SETTINGS, ...settings })

  it('plays Accent loudest, then Normal, then Soft, and Off silent', () => {
    expect(gain('accent')).toBe(1)
    expect(gain('normal')).toBeLessThan(gain('accent'))
    expect(gain('soft')).toBeLessThan(gain('normal'))
    expect(gain('soft')).toBeGreaterThan(0)
    expect(gain('off')).toBe(0)
  })

  it('plays Normal as a quieter accent, at 0.6 of it', () => {
    expect(gain('normal')).toBeCloseTo(0.6)
  })

  it('plays a Soft beat exactly as loud as a Soft click between the beats', () => {
    expect(gain('soft')).toBe(gain('subdivision'))
    expect(gain('soft', { volume: 1.3 })).toBe(gain('subdivision', { volume: 1.3 }))
  })

  it('scales every click by the one volume', () => {
    expect(gain('accent', { volume: 0.5 })).toBe(0.5)
    expect(gain('normal', { volume: 0 })).toBe(0)
    expect(gain('subdivision', { volume: 1.5 })).toBeCloseTo(gain('subdivision') * 1.5)
  })
})

describe('metronomeBeat', () => {
  // Eighths at 120 BPM in 4/4: a beat every 0.5 s, an & 0.25 s after each, scheduled from time 10.
  const eighths: MetronomeSettings = { ...at120, clicks: 2, clickLevels: ['soft'] }
  const timeline = recordEvents([], metronomeSchedule(eighths, 'start', 4).events, 10)
  const beatHeardAt = (time: number) => metronomeBeat(playheadAt(timeline, time)!.position)

  it('is the beat heard, counted from 0, held through the clicks between', () => {
    expect(beatHeardAt(10)).toEqual({ bar: 0, beat: 0 })
    expect(beatHeardAt(10.3)).toEqual({ bar: 0, beat: 0 })
    expect(beatHeardAt(10.5)).toEqual({ bar: 0, beat: 1 })
    expect(beatHeardAt(11.9)).toEqual({ bar: 0, beat: 3 })
  })

  it('carries on into the next bar', () => {
    expect(beatHeardAt(12)).toEqual({ bar: 1, beat: 0 })
    expect(beatHeardAt(13.6)).toEqual({ bar: 1, beat: 3 })
  })
})

describe('the dial', () => {
  it('turns clockwise as positive, in turns, by points around its centre on the screen', () => {
    // From the top to the right is a quarter turn clockwise, with y growing downwards.
    expect(dialTurn({ x: 0, y: -10 }, { x: 10, y: 0 })).toBeCloseTo(0.25)
    expect(dialTurn({ x: 10, y: 0 }, { x: 0, y: -10 })).toBeCloseTo(-0.25)
  })

  it('reads a small move across the left of the ring as the small turn it is', () => {
    // Just above the left, then just below it: a little anticlockwise, not most of a turn.
    expect(dialTurn({ x: -10, y: -1 }, { x: -10, y: 1 })).toBeCloseTo(-0.0317, 3)
    expect(dialTurn({ x: -10, y: 1 }, { x: -10, y: -1 })).toBeCloseTo(0.0317, 3)
  })

  it('moves the BPM 60 for a whole turn from where the drag began, as a whole number', () => {
    expect(dialBpm(92, 0.25)).toBe(107)
    expect(dialBpm(92, -0.1)).toBe(86)
    expect(dialBpm(92, 1 / 120)).toBe(93) // half a BPM rounds up
  })

  it("stops at the metronome's slowest and fastest", () => {
    expect(dialBpm(30, -1)).toBe(20)
    expect(dialBpm(280, 2)).toBe(300)
  })
})
