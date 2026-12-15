// The playback timeline: what the engine has scheduled, on the audio clock, so the notation can
// place the playhead on the hit the drummer is hearing and the header can show where playback is.

import { TICKS_PER_BEAT } from './model'
import type { Meter } from './model'
import type { PlayPosition, ScheduledEvent } from './schedule'

/** One scheduled event: when it sounds, where it is and whether it's a hit on the staff. */
export interface TimelineEntry {
  time: number
  /** An exercise or groove hit, as opposed to a click. */
  staffHit?: boolean
  position: PlayPosition
}

/** Where playback is at a moment, and where the latest hit on the staff is. */
export interface Playhead {
  position: PlayPosition
  /** The latest staff hit, where the notation draws the playhead line. None during a response, or after it until the call strikes one. */
  hit?: PlayPosition
}

/**
 * The timeline with a window of scheduled events added, the window starting at audio-clock time
 * `start`. Exercise and groove events are staff hits; clicks are not. The result stays in time
 * order, even when a swung & from the last window lands after the start of this one.
 */
export function recordEvents(
  timeline: readonly TimelineEntry[],
  events: readonly ScheduledEvent[],
  start: number,
): TimelineEntry[] {
  const result = [...timeline]
  for (const event of events) {
    // A grace note or a double's second stroke isn't a struck note, so the playhead never moves to it.
    if (event.grace || event.secondStroke) continue
    const entry: TimelineEntry = { time: start + event.time, position: event.position }
    if (event.kind !== 'click') entry.staffHit = true
    let i = result.length
    while (i > 0 && result[i - 1].time > entry.time) i--
    result.splice(i, 0, entry)
  }
  return result
}

/**
 * The playhead at `time`, from a timeline in time order: the position of the latest event that
 * has sounded, and the latest staff hit, which holds until the next or until a response begins.
 * Undefined before anything has sounded.
 */
export function playheadAt(timeline: readonly TimelineEntry[], time: number): Playhead | undefined {
  const last = lastAt(timeline, time)
  if (last < 0) return undefined
  const hit = lastHit(timeline, last)
  const { position } = timeline[last]
  return hit < 0 ? { position } : { hit: timeline[hit].position, position }
}

/** A manual takeover at an unscheduled tick, which may fall between clicks. */
export interface TempoChange {
  time: number
  tick: number
  bpm: number
}

/** The heard interval drives the dial until the drummer takes over by hand. */
export function heardRampBpmAt(timeline: readonly TimelineEntry[], time: number, changes: readonly TempoChange[]): number | undefined {
  const entry = timeline[lastAt(timeline, time)]
  if (!entry || entry.time < (changes.at(-1)?.time ?? 0)) return undefined
  return entry.position.ramp?.bpm
}

/**
 * How far through its beat the timeline is at `time`, for a marker that moves from beat to beat:
 * the latest beat heard (a position on a beat, its tick a multiple of TICKS_PER_BEAT) and the
 * share of the beat since, 0–1, a beat lasting `secondsPerBeat` (the next beat is seldom scheduled
 * yet). Undefined before the first beat is heard.
 */
export function beatProgressAt(
  timeline: readonly TimelineEntry[],
  time: number,
  secondsPerBeat: number,
  changes: readonly TempoChange[] = [],
): { from: PlayPosition; progress: number } | undefined {
  const last = lastBeat(timeline, lastAt(timeline, time))
  if (last < 0) return undefined
  const from = timeline[last]
  // The schedule may already be in a faster interval than the beat reaching the speakers.
  if (from.position.ramp) secondsPerBeat = 60 / from.position.ramp.bpm
  let progress = (time - from.time) / secondsPerBeat
  // A manual edit finishes this beat at a new speed, from the tick where it took over.
  for (const change of changes) {
    if (change.time >= from.time && change.time <= time) {
      progress = (change.tick % TICKS_PER_BEAT) / TICKS_PER_BEAT + (time - change.time) * change.bpm / 60
    }
  }
  return { from: from.position, progress: Math.min(1, Math.max(0, progress)) }
}

/**
 * Where to carry on after pausing at `time`: the first event not yet heard, so nothing heard is
 * played twice. Undefined when the timeline holds nothing later; the engine then carries on from
 * where it stopped scheduling.
 */
export function resumePosition(timeline: readonly TimelineEntry[], time: number): PlayPosition | undefined {
  return timeline[lastAt(timeline, time) + 1]?.position
}

/**
 * The position as the transport display shows it: bar . beat . sixteenth, each counted from 1, or
 * bar . beat . eighth in compound time, where a beat is three eighths. The count-in is bar 0.
 */
export function positionLabel({ bar, tick }: PlayPosition, { compound }: Meter): string {
  const beat = Math.floor(tick / TICKS_PER_BEAT) + 1
  const within = tick % TICKS_PER_BEAT
  const part = Math.floor(within / (TICKS_PER_BEAT / (compound ? 3 : 4))) + 1
  return `${bar < 0 ? 0 : bar + 1} . ${beat} . ${part}`
}

/** Whose turn it is in Call and response: the app's, playing the call, or the drummer's, in the response. */
export type Turn = 'call' | 'response'

/** The turn at a playback position, with Call and response on: none during the count-in. */
export function turnAt({ bar, response }: PlayPosition): Turn | undefined {
  if (bar < 0) return undefined
  return response ? 'response' : 'call'
}

/** The beat the beat count shows at a position: the beat (counted from 0) of a bar of `beats`, and whether it's the count-in. */
export interface CountedBeat {
  countIn: boolean
  beat: number
  beats: number
}

/** The beat count at a playback position: the beat the position falls in, of a bar of `beats`. */
export function beatCountAt({ bar, tick }: PlayPosition, beats: number): CountedBeat {
  return { countIn: bar < 0, beat: Math.floor(tick / TICKS_PER_BEAT), beats }
}

/**
 * The timeline without the entries that no longer matter at `time` or later: what's left gives
 * the same playhead, and the same progress through the beat, from then on.
 */
export function trimTimeline(timeline: readonly TimelineEntry[], time: number): TimelineEntry[] {
  const last = lastAt(timeline, time)
  if (last < 0) return [...timeline]
  const hit = lastHit(timeline, last)
  const beat = lastBeat(timeline, last)
  return timeline.filter((_, i) => i === hit || i === beat || i >= last)
}

/** The index of the last entry sounding at or before `time`, or -1. */
function lastAt(timeline: readonly TimelineEntry[], time: number): number {
  let i = -1
  while (i + 1 < timeline.length && timeline[i + 1].time <= time) i++
  return i
}

/** The index of the last entry on a beat at or before index `from`, or -1. */
function lastBeat(timeline: readonly TimelineEntry[], from: number): number {
  let i = from
  while (i >= 0 && timeline[i].position.tick % TICKS_PER_BEAT !== 0) i--
  return i
}

/** The index of the last staff hit at or before index `from`, or -1 if there's none since the last response. */
function lastHit(timeline: readonly TimelineEntry[], from: number): number {
  for (let i = from; i >= 0 && !timeline[i].position.response; i--) if (timeline[i].staffHit) return i
  return -1
}
