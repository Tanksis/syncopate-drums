import { describe, expect, it } from 'vitest'
import type { DeviceSettings, KitExercise, Mark, PlayPosition, ScheduledEvent, TimelineEntry, TimeSignature } from './index'
import {
  DEFAULT_DEVICE_SETTINGS,
  applyEdit,
  barTicks,
  clickHeard,
  deviceSettingsFrom,
  layerLevels,
  meter,
  newEditorState,
  newExercise,
  playheadAt,
  recordEvents,
  resumePosition,
  schedule,
  setBeat,
  toggleMark,
  toggleTie,
  trimTimeline,
  turnAt,
} from './index'

const off: DeviceSettings = { ...DEFAULT_DEVICE_SETTINGS, countIn: false }
const on: DeviceSettings = { ...off, callAndResponse: true }

/** A 4/4 exercise at 120 BPM (a bar is 2 s), straight, from a snare figure per beat, four to a bar. */
const line = (...beats: string[]): KitExercise => {
  const ex = newExercise({ id: 'e1', now: 0 })
  let bars = Array.from({ length: Math.ceil(beats.length / 4) }, () => ex.bars[0])
  beats.forEach((hits, i) => (bars = setBeat(bars, 'snare', Math.floor(i / 4), i % 4, hits)))
  return { ...ex, bars, practice: { ...ex.practice, bpm: 120, swing: 0.5 } }
}

/** Four bars, each with a note on beat 1 and one on beat 4. */
const four = () => line(...Array.from({ length: 4 }, () => ['x...', '....', '....', 'x...']).flat())

const looping = (ex: KitExercise, first: number, last: number): KitExercise => ({ ...ex, practice: { ...ex.practice, loopRange: { first, last } } })

const run = (ex: KitExercise, device: DeviceSettings, from: PlayPosition | 'start', window: number) => schedule(ex, ex.practice, device, from, window)

/** What the drummer hears: a click that isn't heard and a layer at level 0 left out. */
const heard = (events: ScheduledEvent[], device: DeviceSettings) =>
  events.filter((e) => layerLevels(device)[e.kind] > 0 && (e.kind !== 'click' || clickHeard(e, device)))

/** Each downbeat as its bar, counted from 1 (0 for the count-in), with `?` in the response. */
const turns = (events: ScheduledEvent[]) =>
  events
    .filter((e) => e.kind === 'click' && e.position.tick === 0)
    .map((e) => `${e.position.bar + 1}${e.position.response ? '?' : ''}`)
    .join(' ')

/** Events with their times rounded, so sums of many windows compare with one. */
const rounded = (events: ScheduledEvent[], start = 0) => events.map((e) => ({ ...e, time: Number((start + e.time).toFixed(6)) }))

describe('the Call and response setting', () => {
  it('is off on new and existing devices, and kept once set', () => {
    expect(DEFAULT_DEVICE_SETTINGS.callAndResponse).toBe(false)
    expect(deviceSettingsFrom({ countIn: false }).callAndResponse).toBe(false)
    expect(deviceSettingsFrom({ callAndResponse: true }).callAndResponse).toBe(true)
    expect(deviceSettingsFrom({ callAndResponse: 'yes' }).callAndResponse).toBe(false)
  })

  it('adds no turn to the schedule while off', () => {
    const { events, next } = run(four(), off, 'start', 20)
    expect(turns(events)).toBe('1 2 3 4 1 2 3 4 1 2')
    expect([...events.map((e) => e.position), next].some((p) => 'response' in p)).toBe(false)
  })
})

describe('the turns', () => {
  it('alternate on a one-bar loop', () => {
    expect(turns(run(looping(four(), 1, 1), on, 'start', 10).events)).toBe('2 2? 2 2? 2')
  })

  it('answer bars 3–4 with bars 3–4', () => {
    expect(turns(run(looping(four(), 2, 3), on, 'start', 10).events)).toBe('3 4 3? 4? 3')
  })

  it('answer the whole exercise with no loop set', () => {
    expect(turns(run(four(), on, 'start', 18).events)).toBe('1 2 3 4 1? 2? 3? 4? 1')
  })

  it('come after one count-in', () => {
    expect(turns(run(looping(four(), 0, 0), { ...on, countIn: true }, 'start', 10).events)).toBe('0 1 1? 1 1?')
  })
})

describe('the response', () => {
  it('replays the kit example: sound from 0 to 2 s, none from 2 to 4, and the call again at 4', () => {
    const ex = line('x...', '..x.', '....', 'x...')
    ex.practice = { ...ex.practice, pattern: 'ride', hihatFoot: 'twoAndFour' }
    const device = { ...on, clickMuted: true }
    const { events } = run(ex, device, 'start', 6)
    const sounds = rounded(heard(events, device))
    const call = sounds.filter((e) => e.time < 2)
    expect(new Set(call.map((e) => e.instrument))).toEqual(new Set(['snare', 'ride', 'hihatPedal']))
    expect(sounds.filter((e) => e.time >= 2 && e.time < 4)).toEqual([])
    expect(sounds.filter((e) => e.time >= 4)).toEqual(rounded(call, 4))
  })

  it('schedules a silent beat for each beat, so the position keeps moving', () => {
    const { events } = run(line('xxxx', 'xxxx', 'xxxx', 'xxxx'), on, { bar: 0, tick: 0, response: true }, 2)
    expect(events.map((e) => [e.time, e.kind, e.position])).toEqual(
      [0, 12, 24, 36].map((tick) => [tick / 24, 'click', { bar: 0, tick, response: true }]),
    )
    expect(heard(events, on)).toEqual([])
  })

  const meters: TimeSignature[] = ['4/4', '3/4', '2/4', '6/8', '12/8']
  it.each(meters)('is as long as the call in %s', (timeSignature) => {
    let { exercise } = applyEdit(newEditorState(newExercise({ id: 'e1', now: 0 })), { type: 'setTimeSignature', timeSignature })
    const compound = meter(timeSignature).compound
    exercise = { ...exercise, bars: setBeat(exercise.bars, 'snare', 0, 1, compound ? 'xxx' : 'x.x.') }
    const bar = (barTicks(meter(timeSignature).beats) / 12) * (60 / exercise.practice.bpm)
    const { events } = run(exercise, on, 'start', bar * 3 - 0.001)
    const sounds = rounded(heard(events, on))
    const call = sounds.filter((e) => e.time < bar - 0.001)
    expect(call.some((e) => e.kind === 'exercise')).toBe(true)
    expect(sounds).toEqual([...call, ...rounded(call, bar * 2)])
  })

  it.each([
    ['nothing', {}],
    ['the line', { exerciseMuted: true }],
    ['the groove', { grooveMuted: true }],
    ['the click', { clickMuted: true }],
  ] as const)('is silent, and the call keeps its mix, with %s muted', (_, mutes) => {
    const ex = line('x...', '....', '....', '....')
    ex.practice = { ...ex.practice, pattern: 'ride' }
    const device = { ...on, ...mutes }
    const plain = { ...off, ...mutes }
    const call = heard(run(ex, device, 'start', 2).events, device)
    expect(call).toEqual(heard(run(ex, plain, 'start', 2).events, plain))
    expect(heard(run(ex, device, { bar: 0, tick: 0, response: true }, 2).events, device)).toEqual([])
  })

  it("hears nothing of a double held past the loop's end", () => {
    // Bar 1 ends in a double tied on through bar 2's first beat and more: its second stroke falls after bar 1.
    const ex = line('....', '....', '....', '...x', 'x...', '....', '....', '....')
    const held = looping({ ...ex, bars: toggleMark(toggleTie(ex.bars, 'snare', 1, 0), 'snare', 0, 3, 3, 'double') }, 0, 0)
    const second = (device: DeviceSettings) => run(held, device, 'start', 2).events.filter((e) => e.secondStroke)
    expect(second(off).map((e) => e.time > 2)).toEqual([true])
    expect(second(on)).toEqual([])
  })

  it.each([
    ['flam', [3.975]],
    ['drag', [3.95, 3.975]],
  ] as [Mark, number[]][])("ends with the grace notes of a call that opens with a %s", (mark, times) => {
    const ex = line('x...', '....', '....', '....')
    const marked = { ...ex, bars: toggleMark(ex.bars, 'snare', 0, 0, 0, mark) }
    const graces = rounded(run(marked, on, 'start', 5).events).filter((e) => e.grace && e.time > 0)
    expect(graces.map((e) => e.time)).toEqual(times)
    expect(graces.every((e) => !e.position.response)).toBe(true)
  })
})

describe('many short windows', () => {
  it.each([0.5, 2 / 3])('give the same events and times as one long one, at swing %d', (swing) => {
    const ex = looping(line('x.x.', 'xxx', '...x', 'x.xx', 'x...', 'x.x.', '....', 'xxxx'), 0, 1)
    ex.practice = { ...ex.practice, swing, pattern: 'ride', hihatFoot: 'twoAndFour' }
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
    // Within a window events are in time order; across windows a swung one can land late.
    const key = (e: ScheduledEvent) => `${e.time.toFixed(6).padStart(10, '0')} ${e.kind} ${e.instrument} ${JSON.stringify(e.position)}`
    const sorted = (list: ScheduledEvent[]) => [...list].sort((a, b) => key(a).localeCompare(key(b)))
    expect(sorted(events)).toEqual(sorted(rounded(run(ex, device, 'start', time - 0.001).events)))
  })
})

describe('changing the loop', () => {
  it('in the call, applies at the wrap into the response', () => {
    expect(turns(run(looping(four(), 0, 1), on, { bar: 1, tick: 24 }, 6).events)).toBe('1? 2? 1')
  })

  it('in the response, applies at the wrap into the call', () => {
    expect(turns(run(looping(four(), 0, 1), on, { bar: 1, tick: 24, response: true }, 6).events)).toBe('1 2 1?')
  })

  it.each([[{}], [{ response: true as const }]])('from past the new end, starts the new range at once with its call (%o)', (turn) => {
    expect(turns(run(looping(four(), 0, 1), on, { bar: 3, tick: 24, ...turn }, 6).events)).toBe('1 2 1?')
  })
})

describe('switching it while playing', () => {
  it('on, makes the current pass the call', () => {
    expect(turns(run(looping(four(), 0, 1), on, { bar: 0, tick: 24 }, 6).events)).toBe('2 1? 2?')
  })

  it('off during a response, brings the sound back at the same place in the bar', () => {
    const ex = looping(four(), 0, 1)
    const result = run(ex, off, { bar: 0, tick: 30, response: true }, 6)
    expect(result).toEqual(run(ex, off, { bar: 0, tick: 30 }, 6))
    expect(heard(result.events, off)[0].position).toEqual({ bar: 0, tick: 36 })
  })
})

describe('the timeline through a response', () => {
  /** One bar whose call opens with a rest: a note on 2 and one on 4. */
  const ex = line('....', 'x...', '....', 'x...')
  const timeline: TimelineEntry[] = recordEvents([], run(ex, on, 'start', 6).events, 0)

  it('has no staff hit from the first response beat until the call strikes one again', () => {
    expect(playheadAt(timeline, 1.99)?.hit).toEqual({ bar: 0, tick: 36 })
    expect(playheadAt(timeline, 2)).toEqual({ position: { bar: 0, tick: 0, response: true } })
    expect(playheadAt(timeline, 3.9)).toEqual({ position: { bar: 0, tick: 36, response: true } })
    expect(playheadAt(timeline, 4)).toEqual({ position: { bar: 0, tick: 0 } })
    expect(playheadAt(timeline, 4.5)).toEqual({ hit: { bar: 0, tick: 12 }, position: { bar: 0, tick: 12 } })
  })

  it('tells the turn being heard, though the bar and beat repeat', () => {
    const counted = recordEvents([], run(ex, { ...on, countIn: true }, 'start', 8).events, 0)
    const heardTurn = (time: number) => turnAt(playheadAt(counted, time)!.position)
    expect([0, 1.99, 2, 3.99, 4, 5.99, 6].map(heardTurn)).toEqual([undefined, undefined, 'call', 'call', 'response', 'response', 'call'])
  })

  it('gives the same playhead once trimmed', () => {
    for (const at of [1.6, 2, 2.7, 3.9, 4, 4.5]) {
      const trimmed = trimTimeline(timeline, at)
      for (let time = at; time < 6; time += 0.25) expect(playheadAt(trimmed, time)).toEqual(playheadAt(timeline, time))
    }
    expect(trimTimeline(timeline, 2.7)[0]).toEqual({ time: 2.5, position: { bar: 0, tick: 12, response: true } })
  })

  it('resumes a pause in the same turn', () => {
    expect(resumePosition(timeline, 0.7)).toEqual({ bar: 0, tick: 24 })
    const paused = resumePosition(timeline, 2.7)!
    expect(paused).toEqual({ bar: 0, tick: 24, response: true })
    expect(rounded(run(ex, on, paused, 3).events, 3)).toEqual(rounded(run(ex, on, 'start', 6).events).filter((e) => e.time >= 3))
  })
})
