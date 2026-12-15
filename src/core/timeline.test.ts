import { describe, expect, it } from 'vitest'
import type { KitExercise, PatternId, ScheduledEvent, TimelineEntry } from './index'
import { DEFAULT_DEVICE_SETTINGS, DEFAULT_METRONOME_SETTINGS, beatCountAt, beatProgressAt, metronomeSchedule, newExercise, playheadAt, positionLabel, recordEvents, resumePosition, schedule, trimTimeline } from './index'

/** Count-in beat 4 at 0, then bar 1: a note with the click at 1, a click at 1.5, a note at 1.75. */
const timeline: TimelineEntry[] = [
  { time: 0, position: { bar: -1, tick: 36 } },
  { time: 1, position: { bar: 0, tick: 0 } },
  { time: 1, staffHit: true, position: { bar: 0, tick: 0 } },
  { time: 1.5, position: { bar: 0, tick: 12 } },
  { time: 1.75, staffHit: true, position: { bar: 0, tick: 18 } },
]

/** A blank exercise (the line rests throughout) at 60 BPM, a beat a second, over a pattern. */
const resting = (pattern: PatternId): KitExercise => {
  const ex = newExercise({ id: 'e1', now: 0 })
  return { ...ex, practice: { ...ex.practice, bpm: 60, swing: 0.5, pattern } }
}

/** What the engine records for the first `seconds` of playback from the count-in, starting at time 0. */
const played = (ex: KitExercise, seconds: number) =>
  recordEvents([], schedule(ex, ex.practice, DEFAULT_DEVICE_SETTINGS, 'start', seconds).events, 0)

describe('the playhead', () => {
  it('is nowhere before the first event sounds', () => {
    expect(playheadAt(timeline, -0.1)).toBeUndefined()
  })

  it('marks no hit during the count-in', () => {
    expect(playheadAt(timeline, 0.5)).toEqual({ position: { bar: -1, tick: 36 } })
  })

  it('marks a hit from the moment it sounds', () => {
    expect(playheadAt(timeline, 1)).toEqual({ hit: { bar: 0, tick: 0 }, position: { bar: 0, tick: 0 } })
  })

  it('stays on the hit through a click-only moment, while the position moves on with the clicks', () => {
    expect(playheadAt(timeline, 1.6)).toEqual({ hit: { bar: 0, tick: 0 }, position: { bar: 0, tick: 12 } })
    expect(playheadAt(timeline, 1.8)).toEqual({ hit: { bar: 0, tick: 18 }, position: { bar: 0, tick: 18 } })
  })

  it('follows the groove while the line rests: at the ride on the & of 2 it is at bar 1, tick 18', () => {
    // A bar of count-in (4 s), then bar 1: the & of 2 sounds at 5.5 s.
    expect(playheadAt(played(resting('ride'), 8), 5.6)?.hit).toEqual({ bar: 0, tick: 18 })
  })

  it("doesn't move on the count-in's clicks", () => {
    expect(playheadAt(played(resting('ride'), 8), 3.5)).toEqual({ position: { bar: -1, tick: 36 } })
  })
})

describe('recording the timeline', () => {
  it('records exercise and groove hits as staff hits, and clicks as not', () => {
    const ex = resting('ride')
    const { events } = schedule(ex, ex.practice, DEFAULT_DEVICE_SETTINGS, { bar: 0, tick: 0 }, 1)
    expect(recordEvents([], events, 10)).toEqual([
      { time: 10, position: { bar: 0, tick: 0 } },
      { time: 10, staffHit: true, position: { bar: 0, tick: 0 } },
    ])
  })

  it("leaves out a flam's grace note: it moves no playhead", () => {
    const grace: ScheduledEvent = { time: -0.025, kind: 'exercise', instrument: 'snare', accent: false, grace: true, position: { bar: 0, tick: 0 } }
    expect(recordEvents([], [grace], 10)).toEqual([])
  })

  it("leaves out a double's second stroke: it moves no playhead", () => {
    const second: ScheduledEvent = { time: 0.125, kind: 'exercise', instrument: 'snare', accent: false, secondStroke: true, position: { bar: 0, tick: 0 } }
    expect(recordEvents([], [second], 10)).toEqual([])
  })

  it('keeps the timeline in time order when a swung & lands after the next window starts', () => {

    const late: TimelineEntry = { time: 2.2, staffHit: true, position: { bar: 0, tick: 18 } }
    const ex = resting('off')
    const { events } = schedule(ex, ex.practice, DEFAULT_DEVICE_SETTINGS, { bar: 0, tick: 24 }, 0.5)
    expect(recordEvents([late], events, 2).map((e) => e.time)).toEqual([2, 2.2])
  })
})

describe('trimming the timeline', () => {
  it('drops what has sounded but keeps the latest hit and the current position', () => {
    expect(trimTimeline(timeline, 1.6)).toEqual([
      { time: 1, staffHit: true, position: { bar: 0, tick: 0 } },
      { time: 1.5, position: { bar: 0, tick: 12 } },
      { time: 1.75, staffHit: true, position: { bar: 0, tick: 18 } },
    ])
  })

  it('keeps the beat heard once a click or hit after it has sounded, so the progress through it goes on', () => {
    const metronome = { ...DEFAULT_METRONOME_SETTINGS, bpm: 60, clicks: 2 as const, clickLevels: ['soft' as const] }
    const clicks = recordEvents([], metronomeSchedule(metronome, 'start', 3).events, 0)
    const trimmed = trimTimeline(clicks, 1.6)
    expect(beatProgressAt(trimmed, 1.75, 1)).toEqual({ from: { bar: 0, tick: 12 }, progress: 0.75 })
    expect(trimmed[0].time).toBe(1)
  })

  it('keeps everything before the first event sounds', () => {
    expect(trimTimeline(timeline, -1)).toEqual(timeline)
  })
})

describe('the position shown in the transport display', () => {
  const simple = { beats: 4, compound: false }
  it('shows bar . beat . sixteenth in 4/4, counting from 1', () => {
    expect(positionLabel({ bar: 0, tick: 0 }, simple)).toBe('1 . 1 . 1')
    expect(positionLabel({ bar: 6, tick: 30 }, simple)).toBe('7 . 3 . 3')
    expect(positionLabel({ bar: 1, tick: 47 }, simple)).toBe('2 . 4 . 4')
  })

  it('shows the same in 3/4, and a triplet note under the sixteenth it falls in', () => {
    const threeFour = { beats: 3, compound: false }
    expect(positionLabel({ bar: 2, tick: 33 }, threeFour)).toBe('3 . 3 . 4')
    expect(positionLabel({ bar: 0, tick: 4 }, threeFour)).toBe('1 . 1 . 2')
  })

  it('counts eighths, three to a beat, in 6/8', () => {
    const sixEight = { beats: 2, compound: true }
    expect(positionLabel({ bar: 0, tick: 0 }, sixEight)).toBe('1 . 1 . 1')
    expect(positionLabel({ bar: 0, tick: 8 }, sixEight)).toBe('1 . 1 . 3')
    expect(positionLabel({ bar: 3, tick: 16 }, sixEight)).toBe('4 . 2 . 2')
  })

  it('shows the count-in as bar 0', () => {
    expect(positionLabel({ bar: -1, tick: 0 }, simple)).toBe('0 . 1 . 1')
    expect(positionLabel({ bar: -1, tick: 36 }, simple)).toBe('0 . 4 . 1')
  })
})

describe('the beat count', () => {
  it('counts the count-in, saying so', () => {
    expect(beatCountAt({ bar: -1, tick: 24 }, 4)).toEqual({ countIn: true, beat: 2, beats: 4 })
  })

  it('counts each beat of a bar, from 0', () => {
    expect([0, 12, 24, 36].map((tick) => beatCountAt({ bar: 2, tick }, 4))).toEqual([
      { countIn: false, beat: 0, beats: 4 },
      { countIn: false, beat: 1, beats: 4 },
      { countIn: false, beat: 2, beats: 4 },
      { countIn: false, beat: 3, beats: 4 },
    ])
  })

  it('holds the beat between beats: the & of 2 is still beat 2', () => {
    expect(beatCountAt({ bar: 0, tick: 18 }, 4).beat).toBe(1)
  })

  it('counts the last beat before the loop wraps, then 1 again, not the count-in', () => {
    // A one-bar exercise: a bar of count-in (4 s), the bar from 4 s, and the loop back to it at 8 s.
    const timeline = played(resting('off'), 9)
    const countAt = (time: number) => beatCountAt(playheadAt(timeline, time)!.position, 4)
    expect(countAt(7.5)).toEqual({ countIn: false, beat: 3, beats: 4 })
    expect(countAt(8.1)).toEqual({ countIn: false, beat: 0, beats: 4 })
  })
})

describe('resuming after a pause', () => {
  it('carries on from the first event not yet heard', () => {
    expect(resumePosition(timeline, -0.1)).toEqual({ bar: -1, tick: 36 })
    expect(resumePosition(timeline, 1.2)).toEqual({ bar: 0, tick: 12 })
  })

  it('does not replay an event heard at the moment of pausing', () => {
    expect(resumePosition(timeline, 1.5)).toEqual({ bar: 0, tick: 18 })
  })

  it('leaves it to the engine once everything scheduled has been heard', () => {
    expect(resumePosition(timeline, 2)).toBeUndefined()
  })
})

describe('beatProgressAt', () => {
  // Eighths at 120 BPM in 4/4: a beat every 0.5 s and an & between, scheduled from time 10.
  const metronome = { ...DEFAULT_METRONOME_SETTINGS, bpm: 120, clicks: 2 as const, clickLevels: ['soft' as const] }
  const timeline = recordEvents([], metronomeSchedule(metronome, 'start', 2.2).events, 10)

  it('is the share of the beat since the beat heard, the & between ignored', () => {
    expect(beatProgressAt(timeline, 10.25, 0.5)).toEqual({ from: { bar: 0, tick: 0 }, progress: 0.5 })
    expect(beatProgressAt(timeline, 10.6, 0.5)?.from).toEqual({ bar: 0, tick: 12 })
    expect(beatProgressAt(timeline, 10.6, 0.5)?.progress).toBeCloseTo(0.2)
  })

  it('needs no next beat scheduled, and stops at the beat’s end', () => {
    expect(beatProgressAt(timeline, 11.75, 0.5)).toEqual({ from: { bar: 0, tick: 36 }, progress: 0.5 })
    expect(beatProgressAt(timeline, 30, 0.5)?.progress).toBe(1)
  })

  it('is undefined before the first beat', () => {
    expect(beatProgressAt(timeline, 9.9, 0.5)).toBeUndefined()
  })
})
