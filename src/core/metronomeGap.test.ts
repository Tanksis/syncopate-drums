import { describe, expect, it } from 'vitest'
import type { MetronomeSettings, PlayPosition, ScheduledEvent } from './index'
import {
  CLICKS_PER_BEAT, DEFAULT_METRONOME_SETTINGS, beatProgressAt, deviceSettingsFrom, gapPhase, metronomeClickGain,
  metronomeSchedule, plainClicks, playheadAt, recordEvents, trimTimeline, withTimeSignature,
} from './index'

const gap = { ...DEFAULT_METRONOME_SETTINGS, bpm: 120, gap: true }
const phaseAt = (events: ScheduledEvent[], time: number) => gapPhase(playheadAt(recordEvents([], events, 0), time)!.position)

describe('Gap settings', () => {
  const stored = (metronome: unknown) => deviceSettingsFrom({ metronome }).metronome

  it('starts old devices with Gap off and one bar each way', () => {
    expect(stored({ bpm: 110 })).toMatchObject({ bpm: 110, gap: false, barsOn: 1, barsOff: 1 })
  })

  it.each([null, '2', true, -1, 0, 2.5, 17, NaN, Infinity, {}])('defaults only the invalid fields (%s)', (bad) => {
    expect(stored({ gap: 'on', barsOn: bad, barsOff: 16 })).toMatchObject({ gap: false, barsOn: 1, barsOff: 16 })
    expect(stored({ gap: true, barsOn: 2, barsOff: bad })).toMatchObject({ gap: true, barsOn: 2, barsOff: 1 })
  })
})

describe('Gap playback', () => {
  it('leaves the ordinary schedule untouched when disabled, whatever the stored lengths', () => {
    const off = { ...gap, gap: false }
    const ordinary = metronomeSchedule(off, 'start', 6)
    expect(metronomeSchedule({ ...off, barsOn: 7, barsOff: 16 }, 'start', 6)).toEqual(ordinary)
    expect(ordinary.events.filter((e) => e.accent).map((e) => e.time)).toEqual([0, 2, 4])
    expect(ordinary.next).toStrictEqual({ bar: 3, tick: 0 })
    expect(ordinary.events.every((e) => !('gap' in e.position))).toBe(true)
  })

  it('plays downbeats at 0 and 4 seconds with every click from 2 to 4 seconds silent', () => {
    const { events } = metronomeSchedule({ ...gap, ...plainClicks(6) }, 'start', 6)
    expect(events.filter((e) => e.accent).map((e) => e.time)).toEqual([0, 4])
    expect(events.filter((e) => metronomeClickGain(e.level!, gap) === 0)).toEqual(events.filter((e) => e.time >= 2 && e.time < 4))
    expect(events).toHaveLength(72)
    expect(phaseAt(events, 1.999)).toEqual({ silent: false, bar: 1, total: 1 })
    expect(phaseAt(events, 2)).toEqual({ silent: true, bar: 1, total: 1 })
    expect(phaseAt(events, 4)).toEqual({ silent: false, bar: 1, total: 1 })
  })

  it.each([[1, 4], [6, 8], [7, 8], [16, 16]] as const)('counts two on and three off repeatedly in %i/%i at every click density', (beats, note) => {
    const meter = withTimeSignature({ ...gap, barsOn: 2, barsOff: 3 }, beats, note)
    for (const clicks of CLICKS_PER_BEAT) {
      const settings = { ...meter, ...plainClicks(clicks) }
      const { events, nextTime } = metronomeSchedule(settings, 'start', 10 * beats / 2)
      expect(events).toHaveLength(10 * beats * clicks)
      expect(nextTime).toBe(10 * beats / 2)
      for (let bar = 0; bar < 10; bar++) {
        const inBar = events.filter((e) => e.position.bar === bar)
        const silent = bar % 5 >= 2
        expect(inBar[0].time).toBe(bar * beats / 2)
        expect(inBar.every((e) => (e.level === 'off') === silent)).toBe(true)
        expect(gapPhase(inBar.at(-1)!.position)).toEqual({ silent, bar: bar % 5 + (silent ? -1 : 1), total: silent ? 3 : 2 })
      }
    }
  })

  it('keeps edited levels, volume and positions through split windows and across silent bars', () => {
    const settings: MetronomeSettings = {
      ...gap, volume: 0.6, levels: ['normal', 'off', 'accent', 'soft'], clicks: 4, clickLevels: ['normal', 'soft', 'off'],
    }
    const original = structuredClone(settings)
    const full = metronomeSchedule(settings, 'start', 6)
    let from: PlayPosition | 'start' = 'start'
    let start = 0
    const joined: ScheduledEvent[] = []
    for (let i = 0; i < 48; i++) {
      const window = metronomeSchedule(settings, from, 0.11)
      joined.push(...window.events.map((e) => ({ ...e, time: e.time + start })))
      start += window.nextTime
      from = window.next
    }
    expect(joined).toEqual(full.events)
    expect(start).toBe(full.nextTime)
    expect(from).toEqual(full.next)
    const levels = joined.map((e) => e.level)
    expect(levels.slice(32)).toEqual(levels.slice(0, 16))
    expect(levels.slice(16, 32)).toEqual(Array(16).fill('off'))
    expect(settings).toEqual(original)
  })

  it('keeps an all-Off bar in the On phase and preserves the beat anchor during silence', () => {
    const settings: MetronomeSettings = { ...gap, levels: Array(4).fill('off'), clicks: 4, clickLevels: ['off', 'off', 'off'] }
    const { events } = metronomeSchedule(settings, 'start', 5)
    expect(events.every((e) => e.level === 'off')).toBe(true)
    expect(phaseAt(events, 1)?.silent).toBe(false)
    const timeline = trimTimeline(recordEvents([], events, 0), 2.375)
    expect(gapPhase(playheadAt(timeline, 2.375)!.position)?.silent).toBe(true)
    expect(beatProgressAt(timeline, 2.375, 0.5)).toMatchObject({ from: { bar: 1, tick: 0 }, progress: 0.75 })
    expect(phaseAt(events, 4)?.silent).toBe(false)
  })
})

describe('live Gap edits', () => {
  it('enables at the next unscheduled downbeat and uses only the latest requested lengths there', () => {
    const first = metronomeSchedule({ ...gap, gap: false }, 'start', 2.5)
    const edit = metronomeSchedule({ ...gap, barsOn: 6 }, first.next, 0.5)
    expect(phaseAt(edit.events, 0)).toBeUndefined()
    const last = metronomeSchedule({ ...gap, barsOn: 2 }, edit.next, 6)
    expect(phaseAt(last.events, 0.5)).toBeUndefined()
    expect(phaseAt(last.events, 1)).toEqual({ silent: false, bar: 1, total: 2 })
    expect(phaseAt(last.events, 3)).toEqual({ silent: false, bar: 2, total: 2 })
    expect(phaseAt(last.events, 5)?.silent).toBe(true)
  })

  it('finishes a silent bar after disabling or changing either length and resets on restart', () => {
    const settings = { ...gap, barsOff: 4 }
    const first = metronomeSchedule(settings, 'start', 2.01)
    for (const edit of [{ gap: false }, { barsOn: 2 }, { barsOff: 2 }]) {
      const last = metronomeSchedule({ ...settings, ...edit }, first.next, 2)
      expect(last.events.map((e) => e.level)).toEqual(['off', 'off', 'off', 'accent'])
      expect(gapPhase(last.events[0].position)).toEqual({ silent: true, bar: 1, total: 4 })
      expect(gapPhase(last.events.at(-1)!.position)).toEqual(edit.gap === false ? undefined : { silent: false, bar: 1, total: edit.barsOn ?? 1 })
    }
    expect(metronomeSchedule(settings, 'start', 0.1).events[0].level).toBe('accent')
  })

  it('restarts on a meter change, including when the denominator alone changes', () => {
    const settings = { ...gap, barsOff: 5 }
    const first = metronomeSchedule(settings, 'start', 3.5)
    for (const beats of [2, 4, 6]) {
      const { events } = metronomeSchedule(withTimeSignature(settings, beats, 8), first.next, 2)
      const downbeat = events.find((e) => e.position.tick === 0)!
      expect(downbeat.time).toBe(Math.max(0, (beats - 3) / 2))
      expect(downbeat.level).toBe('accent')
      expect(gapPhase(downbeat.position)).toEqual({ silent: false, bar: 1, total: 1 })
    }
  })

  it('keeps the cycle across other edits, including a manual tempo change', () => {
    const first = metronomeSchedule(gap, 'start', 1.5)
    const next = metronomeSchedule({ ...gap, bpm: 60, ...plainClicks(2), sound: 'woodBlock', volume: 0.8, visual: 'ring' }, first.next, 6)
    expect(next.events.filter((e) => e.level === 'off').map((e) => e.time)).toEqual([1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5])
  })
})
