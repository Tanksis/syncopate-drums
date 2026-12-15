// The metronome: its own screen's settings, and the clicks they make (ADR 0014).

import { MAX_BPM, MAX_VOLUME, TICKS_PER_BEAT, clampBpm } from './units'
import type { PlayPosition, ScheduledEvent, ScheduleResult } from './schedule'

/** The metronome goes slower than an exercise; both top out at MAX_BPM. */
export const MIN_METRONOME_BPM = 20

/** The most beats a bar of the metronome holds. */
export const MAX_BEATS = 16

/** Keeps a metronome tempo inside MIN_METRONOME_BPM–MAX_BPM, as a whole number. */
export function clampMetronomeBpm(bpm: number): number {
  return clampBpm(bpm, MIN_METRONOME_BPM)
}

/** How a beat block plays: tapping a block cycles it through these, in this order. */
export type BeatLevel = 'accent' | 'normal' | 'soft' | 'off'

export const BEAT_LEVELS: readonly BeatLevel[] = ['accent', 'normal', 'soft', 'off']

/** The note value a time signature counts in: the bottom number. */
export type NoteValue = 2 | 4 | 8 | 16

export const NOTE_VALUES: readonly NoteValue[] = [2, 4, 8, 16]

/** The click's sounds, both synthesized: Beep is the Practice screen's click. */
export type MetronomeSound = 'beep' | 'woodBlock'

export const METRONOME_SOUNDS: readonly MetronomeSound[] = ['beep', 'woodBlock']

/**
 * What shows the beat besides the lit block: a dot bouncing from block to block, landing on each
 * on its beat (the default: a moving marker with a clear landing drives timing nearly as well as
 * sound, where flashes do poorly); the dial's ring, its beat's dot lit; a flash; or nothing.
 */
export type MetronomeVisual = 'bounce' | 'ring' | 'flash' | 'off'

export const METRONOME_VISUALS: readonly MetronomeVisual[] = ['bounce', 'ring', 'flash', 'off']

/** Which beats the Flash visual flashes on. */
export type FlashOn = 'beatOne' | 'everyBeat'

export const FLASH_ON: readonly FlashOn[] = ['beatOne', 'everyBeat']

/** How many clicks a beat has: the beat itself and the clicks evenly between. 6 divides TICKS_PER_BEAT; 5 doesn't. */
export type ClicksPerBeat = 1 | 2 | 3 | 4 | 6

export const CLICKS_PER_BEAT: readonly ClicksPerBeat[] = [1, 2, 3, 4, 6]

/** How a click after the beat plays: tapping its dot cycles Soft → Normal → Off. */
export type ClickLevel = 'soft' | 'normal' | 'off'

export const CLICK_LEVELS: readonly ClickLevel[] = ['soft', 'normal', 'off']

/** A click's next level when its dot is tapped. */
export function cycleClickLevel(level: ClickLevel): ClickLevel {
  return CLICK_LEVELS[(CLICK_LEVELS.indexOf(level) + 1) % CLICK_LEVELS.length]
}

/** The ticks within a beat where each of its clicks falls, the beat itself first. */
export function clickTicks(clicks: ClicksPerBeat): number[] {
  return Array.from({ length: clicks }, (_, i) => (i * TICKS_PER_BEAT) / clicks)
}

/** The counting syllables of a beat's clicks: 1 e & a, 1 trip let, 1 &, and so on. */
export function clickSyllables(clicks: ClicksPerBeat, beat = 1): string[] {
  const rest: Record<ClicksPerBeat, string[]> = { 1: [], 2: ['&'], 3: ['trip', 'let'], 4: ['e', '&', 'a'], 6: ['la', 'li', '&', 'la', 'li'] }
  return [`${beat}`, ...rest[clicks]]
}

/** A beat's clicks: how many, and how each after the beat plays. */
export interface ClickPattern {
  clicks: ClicksPerBeat
  /** One per click after the first (the beat, set by its block). */
  clickLevels: ClickLevel[]
}

/** Clicks per beat, all Soft after the beat: what choosing a number of clicks gives. */
export function plainClicks(clicks: ClicksPerBeat): ClickPattern {
  return { clicks, clickLevels: Array.from({ length: clicks - 1 }, (): ClickLevel => 'soft') }
}

/** A shortcut that sets the clicks: drawn as a tiny line with its dots. */
export interface ClickShortcut extends ClickPattern {
  name: string
}

const pattern = (name: string, clicks: ClicksPerBeat, marks: string): ClickShortcut => ({
  name,
  clicks,
  clickLevels: [...marks].map((mark): ClickLevel => (mark === 'x' ? 'soft' : 'off')),
})

/** The Start from shortcuts, in order. Each mark after the beat: x a Soft click, . an Off one. */
export const CLICK_SHORTCUTS: readonly ClickShortcut[] = [
  pattern('Quarters', 1, ''),
  pattern('Eighths', 2, 'x'),
  pattern('Triplets', 3, 'xx'),
  pattern('Shuffle', 3, '.x'),
  pattern('Sixteenths', 4, 'xxx'),
  pattern('Dotted', 4, '..x'),
  pattern('Gallop', 4, '.xx'),
  pattern('Sextuplets', 6, 'xxxxx'),
]

/**
 * The rhythm a beat's clicks make, when it is a common one ("the shuffle", "dotted eighth and
 * sixteenth"); undefined otherwise. The beat itself always counts as sounding: its block sets it.
 */
export function clickPatternName(clicks: ClicksPerBeat, clickLevels: readonly ClickLevel[]): string | undefined {
  if (clickLevels.length !== clicks - 1) return undefined
  const marks = ['x', ...clickLevels.map((level) => (level === 'off' ? '.' : 'x'))].join('')
  const names: Record<string, string> = {
    x: 'quarter notes',
    xx: 'eighth notes',
    'x.': 'quarter notes',
    xxx: 'triplets',
    'x.x': 'the shuffle',
    'x..': 'quarter notes',
    xxxx: 'sixteenth notes',
    'x..x': 'dotted eighth and sixteenth',
    'x.xx': 'the gallop: eighth and two sixteenths',
    'xxx.': 'two sixteenths and an eighth',
    'xx.x': 'sixteenth, eighth, sixteenth',
    'x.x.': 'eighth notes',
    'x...': 'quarter notes',
    xxxxxx: 'sextuplets',
    'x.x.x.': 'triplets',
    'x..x..': 'eighth notes',
    'x.....': 'quarter notes',
  }
  return names[marks]
}

/**
 * The clicks an old stored subdivision played (before clicks per beat): the fewest clicks whose
 * grid holds its onsets, a Soft click on each onset after the beat and an Off one elsewhere. A
 * picture that rested its first onset still played the beat, so eighths and the off-beat eighth
 * both become 2 clicks with the second Soft.
 */
const SUBDIVISION_ONSETS: Record<string, readonly number[]> = {
  quarter: [0],
  eighths: [0, 1 / 2],
  offbeatEighth: [1 / 2],
  dottedEighth: [0, 3 / 4],
  triplet: [0, 1 / 3, 2 / 3],
  tripletFirstRest: [1 / 3, 2 / 3],
  tripletMiddleRest: [0, 2 / 3],
  tripletLastRest: [0, 1 / 3],
  sixteenths: [0, 1 / 4, 1 / 2, 3 / 4],
  eighthTwoSixteenths: [0, 1 / 2, 3 / 4],
  twoSixteenthsEighth: [0, 1 / 4, 1 / 2],
  sixteenthEighthSixteenth: [0, 1 / 4, 3 / 4],
}

export function clicksFromSubdivision(id: string): ClickPattern | undefined {
  const onsets = SUBDIVISION_ONSETS[id]
  if (!onsets) return undefined
  const onGrid = (clicks: number) => onsets.every((onset) => Math.abs(onset * clicks - Math.round(onset * clicks)) < 1e-9)
  const clicks = CLICKS_PER_BEAT.find(onGrid)!
  const clickLevels = Array.from({ length: clicks - 1 }, (_, i): ClickLevel => (onsets.some((onset) => Math.abs(onset * clicks - (i + 1)) < 1e-9) ? 'soft' : 'off'))
  return { clicks, clickLevels }
}

/** Each part of a Gap cycle lasts between one and sixteen bars. */
export const MAX_GAP_BARS = 16

export const MAX_RAMP_ADD = 20
export const MAX_RAMP_EVERY = 16

export interface MetronomeSettings {
  ramp: boolean
  rampAdd: number
  rampEvery: number
  rampTarget: number
  gap: boolean
  barsOn: number
  barsOff: number
  /** MIN_METRONOME_BPM–MAX_BPM, counting the time signature's note value. */
  bpm: number
  /** The top number of the time signature, 1–MAX_BEATS. */
  beats: number
  noteValue: NoteValue
  /** One per beat. */
  levels: BeatLevel[]
  /** How many clicks each beat has, the beat itself included. */
  clicks: ClicksPerBeat
  /** How each click after the beat plays: one per click after the first. */
  clickLevels: ClickLevel[]
  sound: MetronomeSound
  visual: MetronomeVisual
  flashOn: FlashOn
  /** Every click's volume, beats and the clicks between alike, from 0 (silent) to MAX_VOLUME; 1 is its usual level. */
  volume: number
}

/** A bar of levels for a time signature: beat 1 accented, the rest soft. */
function freshLevels(beats: number): BeatLevel[] {
  return Array.from({ length: beats }, (_, beat) => (beat === 0 ? 'accent' : 'soft'))
}

export const DEFAULT_METRONOME_SETTINGS: MetronomeSettings = {
  ramp: false,
  rampAdd: 5,
  rampEvery: 4,
  rampTarget: 120,
  gap: false,
  barsOn: 1,
  barsOff: 1,
  bpm: 92,
  beats: 4,
  noteValue: 4,
  levels: freshLevels(4),
  clicks: 1,
  clickLevels: [],
  sound: 'beep',
  visual: 'bounce',
  flashOn: 'beatOne',
  volume: 1,
}

/**
 * A metronome as stored, over the defaults for any setting added since. A sound or a number of
 * clicks the app doesn't have falls back to the default, numbers are kept in range, and the levels
 * are padded with Soft or cut to the beats (the click levels to the clicks). A metronome stored
 * before there was one volume takes its beats' volume; one stored with a subdivision picture takes
 * the clicks it played.
 */
export function metronomeSettingsFrom(stored: unknown): MetronomeSettings {
  const s: Record<string, unknown> = typeof stored === 'object' && stored !== null ? { ...stored } : {}
  const defaults = DEFAULT_METRONOME_SETTINGS
  const number = (value: unknown) => (typeof value === 'number' && !Number.isNaN(value) ? value : undefined)
  const oneOf = <T>(value: unknown, options: readonly T[], fallback: T) => (options.includes(value as T) ? (value as T) : fallback)
  const volume = (value: unknown, fallback: number) => Math.min(MAX_VOLUME, Math.max(0, number(value) ?? fallback))
  const integer = (value: unknown, min: number, max: number, fallback: number) =>
    typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : fallback
  const storedBeats = number(s.beats)
  const beats = storedBeats !== undefined && Number.isInteger(storedBeats) && storedBeats >= 1 && storedBeats <= MAX_BEATS ? storedBeats : defaults.beats
  const storedLevels: unknown = s.levels
  const levels = Array.isArray(storedLevels)
    ? Array.from({ length: beats }, (_, beat): BeatLevel => oneOf(storedLevels[beat], BEAT_LEVELS, 'soft'))
    : freshLevels(beats)
  return {
    ramp: typeof s.ramp === 'boolean' ? s.ramp : defaults.ramp,
    rampAdd: integer(s.rampAdd, 1, MAX_RAMP_ADD, defaults.rampAdd),
    rampEvery: integer(s.rampEvery, 1, MAX_RAMP_EVERY, defaults.rampEvery),
    rampTarget: integer(s.rampTarget, MIN_METRONOME_BPM, MAX_BPM, defaults.rampTarget),
    gap: typeof s.gap === 'boolean' ? s.gap : defaults.gap,
    barsOn: integer(s.barsOn, 1, MAX_GAP_BARS, defaults.barsOn),
    barsOff: integer(s.barsOff, 1, MAX_GAP_BARS, defaults.barsOff),
    bpm: clampMetronomeBpm(number(s.bpm) ?? defaults.bpm),
    beats,
    noteValue: oneOf(s.noteValue, NOTE_VALUES, defaults.noteValue),
    levels,
    ...clicksFrom(s),
    sound: oneOf(s.sound, METRONOME_SOUNDS, defaults.sound),
    visual: oneOf(s.visual, METRONOME_VISUALS, defaults.visual),
    flashOn: oneOf(s.flashOn, FLASH_ON, defaults.flashOn),
    volume: volume(s.volume ?? s.beatVolume, defaults.volume),
  }
}

/** The stored clicks, or those an old subdivision played, or a quarter note's. */
function clicksFrom(s: Record<string, unknown>): ClickPattern {
  if (CLICKS_PER_BEAT.includes(s.clicks as ClicksPerBeat)) {
    const clicks = s.clicks as ClicksPerBeat
    const stored = Array.isArray(s.clickLevels) ? s.clickLevels : []
    const clickLevels = Array.from({ length: clicks - 1 }, (_, i): ClickLevel => (CLICK_LEVELS.includes(stored[i]) ? stored[i] : 'soft'))
    return { clicks, clickLevels }
  }
  return (typeof s.subdivision === 'string' && clicksFromSubdivision(s.subdivision)) || plainClicks(1)
}

/** A block's next level when tapped: Accent → Normal → Soft → Off → Accent. */
export function cycleLevel(level: BeatLevel): BeatLevel {
  return BEAT_LEVELS[(BEAT_LEVELS.indexOf(level) + 1) % BEAT_LEVELS.length]
}

/** A new time signature, with the blocks reset to beat 1 accented and the rest soft. */
export function withTimeSignature(settings: MetronomeSettings, beats: number, noteValue: NoteValue): MetronomeSettings {
  return { ...settings, beats, noteValue, levels: freshLevels(beats) }
}

/** The Gap cycle in force when a bar was scheduled. Only carried by a running metronome. */
export interface GapCycle {
  firstBar: number
  barsOn: number
  barsOff: number
  beats: number
  noteValue: NoteValue
}

/** Apply the latest request at the first unscheduled downbeat. Keep a cycle across other edits. */
function gapAtDownbeat(settings: MetronomeSettings, bar: number, cycle?: GapCycle): GapCycle | undefined {
  if (!settings.gap) return undefined
  const { barsOn, barsOff, beats, noteValue } = settings
  if (cycle && cycle.barsOn === barsOn && cycle.barsOff === barsOff && cycle.beats === beats && cycle.noteValue === noteValue) return cycle
  return { firstBar: bar, barsOn, barsOff, beats, noteValue }
}

/** The phase and one-based bar heard at a scheduled position, independent of subsequent edits. */
export function gapPhase({ bar, gap }: PlayPosition) {
  if (!gap) return undefined
  const offset = (bar - gap.firstBar) % (gap.barsOn + gap.barsOff)
  return offset < gap.barsOn
    ? { silent: false, bar: offset + 1, total: gap.barsOn }
    : { silent: true, bar: offset - gap.barsOn + 1, total: gap.barsOff }
}

/** Run-only tempo and the settings that started this interval. Switching Ramp off holds its BPM. */
export interface RampInterval {
  bpm: number
  startBpm: number
  firstBar: number
  enabled: boolean
  add: number
  every: number
  target: number
  beats: number
  noteValue: NoteValue
}

/** A due step waits through silence. Only an actual increase starts the next interval. */
function rampAtDownbeat(settings: MetronomeSettings, bar: number, silent: boolean, run?: RampInterval): RampInterval | undefined {
  const { bpm: startBpm, beats, noteValue, ramp: enabled, rampAdd: add, rampEvery: every, rampTarget: target } = settings
  if (run && (run.beats !== beats || run.noteValue !== noteValue)) run = undefined
  if (!enabled && (!run || run.bpm === startBpm)) return undefined
  if (!run || run.enabled !== enabled || run.add !== add || run.every !== every || run.target !== target) {
    return { bpm: run?.bpm ?? startBpm, startBpm, firstBar: bar, enabled, add, every, target, beats, noteValue }
  }
  if (enabled && !silent && bar - run.firstBar >= every && run.bpm < target) {
    return { ...run, bpm: Math.min(target, run.bpm + add), firstBar: bar }
  }
  return run
}

/**
 * Every click from `from` up to `window` seconds later, looping bar after bar forever. A position's
 * tick counts TICKS_PER_BEAT to a beat, whatever the note value: a beat lasts 60 / BPM seconds, so
 * in 6/8 the BPM counts eighths. An Off beat is still scheduled, silent, so the blocks keep time.
 */
export function metronomeSchedule(settings: MetronomeSettings, from: PlayPosition | 'start', window: number): ScheduleResult {
  const ticksPerBar = settings.beats * TICKS_PER_BEAT
  let position: PlayPosition = from === 'start' ? { bar: 0, tick: 0 } : from
  // A manual tempo takes over at the next tick, even in the middle of a bar.
  if (position.ramp && position.ramp.startBpm !== settings.bpm) {
    position = { ...position }
    delete position.ramp
  }
  let cycle = position.gap
  let run = position.ramp
  // Count whole ticks within a constant-tempo span. Its last tick ends at the old tempo.
  let bpm = run?.bpm ?? settings.bpm
  let spanStart = 0
  const secondsAfter = (ticks: number) => spanStart + (ticks * 60) / (bpm * TICKS_PER_BEAT)
  if (position.tick >= ticksPerBar) position = { bar: position.bar + 1, tick: 0 }
  // The clicks after the beat, by their tick within it: an Off one is still scheduled, silent.
  const between = new Map(clickTicks(settings.clicks).slice(1).map((tick, i) => [tick, settings.clickLevels[i] ?? 'soft']))
  let elapsed = 0
  let silent = gapPhase(position)?.silent ?? false
  const events: ScheduledEvent[] = []
  // Subtracting two span times can leave a fraction of a nanosecond past a downbeat.
  // Keep that boundary unscheduled so a new setting can still apply there.
  const end = run || settings.ramp ? window - 1e-10 : window
  for (let time = 0; time < end; time = secondsAfter(++elapsed)) {
    if (position.tick === 0) {
      cycle = gapAtDownbeat(settings, position.bar, cycle)
      position = { bar: position.bar, tick: 0 }
      if (cycle) position.gap = cycle
      silent = gapPhase(position)?.silent ?? false
      run = rampAtDownbeat(settings, position.bar, silent, run)
      if (run) position.ramp = run
      const nextBpm = run?.bpm ?? settings.bpm
      if (nextBpm !== bpm) {
        spanStart = time
        elapsed = 0
        bpm = nextBpm
      }
    }
    const beatTick = position.tick % TICKS_PER_BEAT
    if (beatTick === 0) {
      const level = silent ? 'off' : settings.levels[position.tick / TICKS_PER_BEAT] ?? 'normal'
      events.push({ time, kind: 'click', instrument: 'click', accent: level === 'accent', level, position })
    } else if (between.has(beatTick)) {
      // A Soft click is the old subdivision click; Normal and Off play as a beat block's.
      const level = silent ? 'off' : between.get(beatTick)!
      events.push({ time, kind: 'click', instrument: 'click', accent: false, level: level === 'soft' ? 'subdivision' : level, position })
    }
    position = position.tick + 1 < ticksPerBar ? { bar: position.bar, tick: position.tick + 1 } : { bar: position.bar + 1, tick: 0 }
    if (cycle) position.gap = cycle
    if (run) position.ramp = run
  }
  return { events, next: position, nextTime: secondsAfter(elapsed) }
}

/** The bar and beat (both counted from 0) a metronome position falls in: what its block and dial dot light. */
export function metronomeBeat({ bar, tick }: PlayPosition): { bar: number; beat: number } {
  return { bar, beat: Math.floor(tick / TICKS_PER_BEAT) }
}

/**
 * How loud each kind of click plays at the usual volume, relative to an accent. Normal is a quieter
 * accent, and Soft is exactly a Soft click between the beats (the engine gives them the same pitches too).
 */
const CLICK_GAIN: Record<BeatLevel | 'subdivision', number> = { accent: 1, normal: 0.6, soft: 0.4, off: 0, subdivision: 0.4 }

/** How loud a click plays, 0–MAX_VOLUME: its level's gain at the volume. */
export function metronomeClickGain(level: BeatLevel | 'subdivision', settings: MetronomeSettings): number {
  return CLICK_GAIN[level] * settings.volume
}

/** Taps further apart than this start a new tempo. */
const TAP_RESTART_MS = 2000

/** How many of the latest gaps between taps the tempo is read from. */
const TAP_GAPS = 4

/**
 * The tempo tapped, from tap times in milliseconds, oldest first: the average of the last few
 * gaps since the taps last restarted. Undefined until there are two taps to measure.
 */
export function tapTempo(taps: readonly number[]): number | undefined {
  const gaps: number[] = []
  for (let i = taps.length - 1; i > 0 && gaps.length < TAP_GAPS; i--) {
    const gap = taps[i] - taps[i - 1]
    if (gap > TAP_RESTART_MS) break
    gaps.push(gap)
  }
  if (gaps.length === 0) return undefined
  const average = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length
  return clampMetronomeBpm(60000 / average)
}

/** The Italian tempo names, each up to (not including) the BPM after it. */
const TEMPO_NAMES: readonly [number, string][] = [
  [60, 'Largo'],
  [76, 'Adagio'],
  [108, 'Andante'],
  [120, 'Moderato'],
  [168, 'Allegro'],
  [Infinity, 'Presto'],
]

/** The tempo name shown under the dial's BPM. */
export function tempoName(bpm: number): string {
  return TEMPO_NAMES.find(([below]) => bpm < below)![1]
}

/** A point on the screen relative to the dial's centre, in px, y growing downwards. */
export interface DialPoint {
  x: number
  y: number
}

/** How far a drag around the dial turned it from one point to the next, in turns: clockwise is positive. */
export function dialTurn(from: DialPoint, to: DialPoint): number {
  const turn = (Math.atan2(to.y, to.x) - Math.atan2(from.y, from.x)) / (2 * Math.PI)
  // Across the left of the ring the angle jumps a whole turn; a move between two points is the shorter way round.
  return turn > 0.5 ? turn - 1 : turn < -0.5 ? turn + 1 : turn
}

/** How many BPM a whole turn of the dial moves the tempo. */
const BPM_PER_TURN = 60

/** The tempo once the dial has turned `turned` turns (clockwise faster) from a drag that began at `startBpm`. */
export function dialBpm(startBpm: number, turned: number): number {
  return clampMetronomeBpm(startBpm + turned * BPM_PER_TURN)
}

/** A scroll of at least this many px in one wheel event is a mouse wheel's notch, a BPM each. */
const WHEEL_NOTCH_PX = 50

/** How far a trackpad scrolls, in px, to move the tempo by one BPM. */
const WHEEL_PX_PER_BPM = 40

/**
 * The BPM a wheel event over the dial moves the tempo by (scrolling up faster), and the scroll
 * gathered towards the next one: a mouse wheel moves it a BPM a notch, and a trackpad's small
 * scrolls are gathered until they make a BPM. `pending` and `deltaY` are in px.
 */
export function wheelSteps(pending: number, deltaY: number): { steps: number; pending: number } {
  if (Math.abs(deltaY) >= WHEEL_NOTCH_PX) return { steps: -Math.sign(deltaY), pending: 0 }
  // A scroll the other way starts the gathering again.
  const gathered = Math.sign(pending) === -Math.sign(deltaY) ? deltaY : pending + deltaY
  // `|| 0` makes a -0 a plain 0.
  const steps = -Math.trunc(gathered / WHEEL_PX_PER_BPM) || 0
  return { steps, pending: gathered + steps * WHEEL_PX_PER_BPM }
}
