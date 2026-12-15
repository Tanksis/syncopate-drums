import { describe, expect, it } from 'vitest'
import type { MetronomeSettings, PlayPosition, ScheduledEvent } from './index'
import {
  DEFAULT_METRONOME_SETTINGS,
  beatProgressAt,
  deviceSettingsFrom,
  gapPhase,
  heardRampBpmAt,
  metronomeSchedule,
  metronomeSettingsFrom,
  plainClicks,
  playheadAt,
  recordEvents,
  trimTimeline,
  withTimeSignature,
} from './index'

const ramp: MetronomeSettings = { ...DEFAULT_METRONOME_SETTINGS, ramp: true, rampTarget: 105 }
const together: MetronomeSettings = { ...ramp, bpm: 120, gap: true, rampAdd: 10, rampEvery: 3, rampTarget: 135 }
const downbeats = (events: ScheduledEvent[]) => events.filter((e) => e.position.tick === 0)
const tempos = (events: ScheduledEvent[]) => downbeats(events).map((e) => e.position.ramp?.bpm)

describe('saved Ramp settings', () => {
  it('starts off on older devices and validates each value independently', () => {
    const defaults = { ramp: false, rampAdd: 5, rampEvery: 4, rampTarget: 120 }
    expect(metronomeSettingsFrom({ bpm: 77 })).toMatchObject(defaults)
    for (const invalid of [null, '5', 0, -1, 2.5, NaN, Infinity, 301]) {
      expect(metronomeSettingsFrom({ ramp: 1, rampAdd: invalid, rampEvery: invalid, rampTarget: invalid })).toMatchObject(defaults)
    }
    expect(metronomeSettingsFrom({ ...together, rampAdd: 21, rampEvery: 17, rampTarget: 19 })).toEqual({ ...together, ...defaults, ramp: true })
    expect(metronomeSettingsFrom({ ...together, rampEvery: 0 })).toEqual({ ...together, rampEvery: 4 })
    for (const [rampAdd, rampEvery, rampTarget] of [[1, 1, 20], [20, 16, 300]]) {
      const metronome = { ...together, rampAdd, rampEvery, rampTarget }
      expect(deviceSettingsFrom({ metronome }).metronome).toEqual(metronome)
    }
  })
})

describe('Ramp at the downbeat', () => {
  it('finishes each four-bar interval before stepping, clips the last Add and holds', () => {
    const { events } = metronomeSchedule(ramp, 'start', 34)
    expect(tempos(events)).toEqual([92, 92, 92, 92, 97, 97, 97, 97, 102, 102, 102, 102, 105, 105])
    expect(ramp.bpm).toBe(92)
  })

  it.each([[20, 20], [92, 60], [300, 300]])('never slows from %i toward %i', (bpm, rampTarget) => {
    const { events } = metronomeSchedule({ ...ramp, bpm, rampTarget, rampEvery: 1 }, 'start', 600 / bpm)
    expect(tempos(events)).toEqual([bpm, bpm, bpm])
  })

  it('waits for the returning click and starts a fresh interval there', () => {
    const { events } = metronomeSchedule(together, 'start', 16)
    expect(tempos(events)).toEqual([120, 120, 120, 120, 130, 130, 130, 130, 135])
    expect(downbeats(events).map((e) => Number(e.time.toFixed(3)))).toEqual([0, 2, 4, 6, 8, 9.846, 11.692, 13.538, 15.385])
    expect(downbeats(events).map((e) => e.level)).toEqual(['accent', 'off', 'accent', 'off', 'accent', 'off', 'accent', 'off', 'accent'])
  })

  it('steps once after a long gap, even if the returning bar is set to Off', () => {
    const { events } = metronomeSchedule({ ...together, beats: 1, levels: ['off'], barsOff: 16, rampEvery: 2 }, 'start', 9)
    expect(events.every((e) => e.level === 'off')).toBe(true)
    expect(tempos(events)).toEqual([...Array(17).fill(120), 130, 130])
  })

  it.each([true, false])('resumes at the same tick and time across exact and split windows with Gap %s', (gap) => {
    const settings = { ...together, ...plainClicks(6), gap }
    const whole = metronomeSchedule(settings, 'start', 17.13)
    const events: ScheduledEvent[] = []
    let from: PlayPosition | 'start' = 'start'
    let start = 0
    for (const end of [2, 3.123, 6, 7.93, 8, 8.11, 12, 15.88, 17.13]) {
      const part = metronomeSchedule(settings, from, end - start)
      events.push(...part.events.map((event) => ({ ...event, time: start + event.time })))
      from = part.next
      start += part.nextTime
    }
    expect(from).toEqual(whole.next)
    expect(start).toBeCloseTo(whole.nextTime, 11)
    expect(events).toEqual(whole.events.map((event) => ({ ...event, time: expect.closeTo(event.time, 11) })))
  })

  it('leaves the transition for the next window, even when the earlier window starts mid-beat', () => {
    const first = metronomeSchedule(together, 'start', 8.01)
    const boundary = 8 + 4 * 240 / 130
    const exact = metronomeSchedule(together, first.next, boundary - first.nextTime)
    expect(exact.next).toMatchObject({ bar: 8, tick: 0 })
    expect(exact.events.every((e) => e.position.ramp?.bpm === 130)).toBe(true)
    const later = metronomeSchedule(together, exact.next, 0.1)
    expect(later.events[0].position.ramp?.bpm).toBe(135)
    expect(later.events[0].time).toBe(0)
  })

  it('uses the heard tempo and phase through silent subdivisions and a trimmed timeline', () => {
    const { events } = metronomeSchedule({ ...together, ...plainClicks(6) }, 'start', 8.4)
    const timeline = recordEvents([], events, 1)
    const before = playheadAt(timeline, 8.999)!.position
    expect(before.ramp?.bpm).toBe(120)
    expect(gapPhase(before)?.silent).toBe(true)
    const after = playheadAt(timeline, 9)!.position
    expect(after.ramp?.bpm).toBe(130)
    expect(gapPhase(after)?.silent).toBe(false)
    const time = 9 + 45 / 130
    const progress = beatProgressAt(trimTimeline(timeline, time), time, 60 / together.bpm)
    expect(progress?.from).toEqual(after)
    expect(progress?.progress).toBeCloseTo(0.75)
  })
})

describe('changes in a run', () => {
  it('holds the dial at the heard tempo until the meter reset actually sounds', () => {
    const start = metronomeSchedule(together, 'start', 8.1)
    const held = { ...together, ramp: false }
    const middle = metronomeSchedule(held, start.next, 2)
    const reset = metronomeSchedule(withTimeSignature(held, 4, 8), middle.next, 2)
    expect(reset.next.ramp).toBeUndefined()
    const timeline = recordEvents(recordEvents([], middle.events, 0), reset.events, middle.nextTime)
    const boundary = middle.nextTime + downbeats(reset.events)[0].time
    expect(heardRampBpmAt(timeline, boundary - 0.01, [])).toBe(130)
    expect(heardRampBpmAt(timeline, boundary, [])).toBeUndefined()
  })

  it('shows manual tempo immediately and moves the marker at the new speed from the takeover tick', () => {
    const { events } = metronomeSchedule(together, 'start', 0.25)
    const timeline = recordEvents([], events, 0)
    const changes = [{ time: 0.25, tick: 6, bpm: 60 }, { time: 0.5, tick: 9, bpm: 120 }]
    expect(heardRampBpmAt(timeline, 0.2, changes)).toBeUndefined()
    expect(beatProgressAt(timeline, 0.2, 1, changes)?.progress).toBeCloseTo(0.4)
    expect(beatProgressAt(timeline, 0.375, 1, changes)?.progress).toBeCloseTo(0.625)
    expect(beatProgressAt(timeline, 0.5625, 1, changes)?.progress).toBeCloseTo(0.875)
  })

  it('keeps Gap in phase while successive Ramp edits resolve on a single downbeat', () => {
    const start = metronomeSchedule(together, 'start', 2.25)
    const interim = metronomeSchedule({ ...together, rampEvery: 1 }, start.next, 0.75)
    const final = metronomeSchedule({ ...together, rampAdd: 7, rampEvery: 2 }, interim.next, 6)
    expect(tempos(final.events)).toEqual([120, 120, 127])
    expect(final.events[0].position.ramp?.every).toBe(3)
    expect(downbeats(final.events).map((e) => gapPhase(e.position)?.silent)).toEqual([false, true, false])
    expect(final.next.gap?.firstBar).toBe(0)
  })

  it('keeps Ramp progress when changing Gap, and lands a waiting step on disabling Gap', () => {
    const start = metronomeSchedule(together, 'start', 2.5)
    const longer = metronomeSchedule({ ...together, barsOff: 8 }, start.next, 5)
    expect(longer.next.ramp?.firstBar).toBe(0)
    expect(longer.next.gap?.firstBar).toBe(2)
    const resumed = metronomeSchedule({ ...together, gap: false }, longer.next, 1)
    expect(tempos(resumed.events)).toEqual([130])
    expect(resumed.events[0].level).toBe('off')
    expect(downbeats(resumed.events)[0].position.gap).toBeUndefined()
  })

  it('holds the raised tempo on disabling Ramp or lowering Target, then starts a full new interval', () => {
    const start = metronomeSchedule(together, 'start', 8 + 120 / 130)
    for (const edit of [{ ramp: false }, { rampTarget: 118 }]) {
      const held = metronomeSchedule({ ...together, ...edit }, start.next, 5 * 240 / 130)
      expect(tempos(held.events)).toEqual([130, 130, 130, 130, 130])
      const resumed = metronomeSchedule(together, held.next, 5 * 240 / 130)
      expect(tempos(resumed.events)).toEqual([130, 130, 130, 130, 135])
      expect(resumed.next.gap?.firstBar).toBe(0)
    }
  })

  it('takes a manual change at the next tick in silence, cancelling the due increase but keeping Gap', () => {
    const start = metronomeSchedule(together, 'start', 7)
    const manual = { ...together, ramp: false, bpm: 60 }
    const changed = metronomeSchedule(manual, start.next, 3.1)
    expect(changed.events.map((e) => [e.time, e.level])).toEqual([[0, 'off'], [1, 'off'], [2, 'accent'], [3, 'soft']])
    expect(changed.next.ramp).toBeUndefined()
    expect(changed.next.gap?.firstBar).toBe(0)
    expect(metronomeSchedule(manual, 'start', 1.5).events.map((e) => e.time)).toEqual([0, 1])
  })

  it('restarts both trainers on a new meter even when the next tick passes the end of the shorter bar', () => {
    const start = metronomeSchedule(together, 'start', 8 + 180 / 130)
    const changed = metronomeSchedule(withTimeSignature(together, 2, 8), start.next, 1.1)
    expect(tempos(changed.events)).toEqual([120, 120])
    expect(changed.events.map((e) => e.time)).toEqual([0, 0.5, 1])
    expect(changed.next.gap?.firstBar).toBe(5)
    expect(changed.next.ramp?.firstBar).toBe(5)
  })

  it('keeps the current bar at its raised BPM through a meter edit, then starts over on the new downbeat', () => {
    const start = metronomeSchedule(together, 'start', 8 + 60 / 130)
    const changed = metronomeSchedule(withTimeSignature(together, 4, 8), start.next, 2.1)
    expect(changed.events.map((e) => e.position.ramp?.bpm)).toEqual([130, 130, 130, 120, 120])
    expect(changed.events[3].time).toBeCloseTo(180 / 130)
    expect(changed.next.gap?.firstBar).toBe(5)
  })

  it('keeps all progress through sound, click and volume changes and clears it on Stop during silence', () => {
    const start = metronomeSchedule(together, 'start', 11)
    const edited = { ...together, ...plainClicks(4), volume: 0, visual: 'off' as const, sound: 'woodBlock' as const }
    const continued = metronomeSchedule(edited, start.next, 0.4)
    expect(continued.next.ramp?.firstBar).toBe(4)
    expect(continued.events.every((e) => gapPhase(e.position)?.silent)).toBe(true)
    expect(metronomeSchedule(edited, 'start', 0.4).events[0].position).toMatchObject({
      bar: 0, tick: 0, gap: { firstBar: 0 }, ramp: { bpm: 120, firstBar: 0 },
    })
  })
})
