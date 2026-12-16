// The exercise model: what an exercise contains and how it is practiced.

import type { CleanRun } from './cleanRuns'
import type { MetronomeSettings } from './metronome'
import type { RudimentFamily } from './rudiments'
import { DEFAULT_METRONOME_SETTINGS, metronomeSettingsFrom } from './metronome'
import { TICKS_PER_BEAT, clampBpm } from './units'

export { MAX_BPM, MAX_VOLUME, MIN_BPM, TICKS_PER_BEAT, clampBpm } from './units'

/** An exercise's time signature, as written at the start of the staff. */
export type TimeSignature = '4/4' | '3/4' | '2/4' | '6/8' | '12/8'

/** The time signatures, in the order the Time group offers them. */
export const TIME_SIGNATURES: readonly TimeSignature[] = ['4/4', '3/4', '2/4', '6/8', '12/8']

/**
 * What a time signature means for the bar: how many beats it has, each `TICKS_PER_BEAT` long, and
 * whether it is compound time, where a beat is a dotted quarter of three eighths: the triplet
 * grid's three positions, written as eighths (ADR 0015).
 */
export interface Meter {
  beats: number
  compound: boolean
}

const METERS: Record<TimeSignature, Meter> = {
  '4/4': { beats: 4, compound: false },
  '3/4': { beats: 3, compound: false },
  '2/4': { beats: 2, compound: false },
  '6/8': { beats: 2, compound: true },
  '12/8': { beats: 4, compound: true },
}

/** The bar a time signature gives each bar of an exercise. */
export function meter(timeSignature: TimeSignature): Meter {
  return METERS[timeSignature]
}

/** How long a bar of this many beats lasts, in ticks. */
export const barTicks = (beats: number) => beats * TICKS_PER_BEAT

/**
 * How many beats the bars have, read from the first one: every bar of an exercise lasts as long
 * as its time signature's bar.
 */
export function barBeats(bars: readonly Bar[]): number {
  return rowBeats(bars[0]?.snare ?? [])
}

/** How many beats one bar's row of items lasts; an exercise with no bars is taken as 4/4. */
export function rowBeats(items: readonly Item[]): number {
  return items.reduce((ticks, item) => ticks + itemTicks(item), 0) / TICKS_PER_BEAT || 4
}

/** A beat's index across the whole exercise: bar × beats + beat. */
export function beatIndex(bar: number, beat: number, beats: number): number {
  return bar * beats + beat
}

/** Swing amounts, as the first eighth's share of the beat: 0.5 is straight. */
export const MIN_SWING = 0.5
export const MAX_SWING = 0.75
/** Triplet swing: the first eighth takes two thirds of the beat. */
export const TRIPLET_SWING = 2 / 3

/** Bumped whenever the stored shape changes; storage and import migrate through it. */
export const SCHEMA_VERSION = 13

export type Hand = 'R' | 'L'

/** An exercise's two rhythms over the same bars: the snare row on top, the kick row under it (ADR 0005). */
export type Row = 'snare' | 'kick'

export const ROWS: readonly Row[] = ['snare', 'kick']

/** A limb of the drummer, and the part of the staff it plays: hands stems up, feet stems down. */
export type Limb = 'hands' | 'feet'

/**
 * A struck note's id: `bar:tick` in the snare row, which sticking overrides are keyed by,
 * `kick:bar:tick` in the kick row, and `darbuka:bar:tick` on a darbuka exercise's one line.
 */
export function noteId(row: Row | 'darbuka', bar: number, tick: number): string {
  return row === 'snare' ? `${bar}:${tick}` : `${row}:${bar}:${tick}`
}
export type StickingMode = 'natural' | 'alternate' | 'off'
export type Duration = 'quarter' | 'eighth' | 'sixteenth'

/** The pattern played on the hands above the exercise, or none; the patterns themselves are in `groove.ts`. */
export type PatternId = 'off' | 'ride' | 'hihatEighths' | 'bell68' | 'shuffle128' | 'slowBlues128'

/** The bass drum under the exercise: none, or feathered, softly on every beat. */
export type BassDrum = 'off' | 'feathered'

export const BASS_DRUM_SETTINGS: readonly BassDrum[] = ['off', 'feathered']

/** The hi-hat foot ostinato played in every bar, or none (ADR 0010). */
export type HihatFoot = 'off' | 'one' | 'quarters' | 'twoAndFour' | 'ands'

export const HIHAT_FOOT_SETTINGS: readonly HihatFoot[] = ['off', 'one', 'quarters', 'twoAndFour', 'ands']

interface ItemBase {
  duration: Duration
  dotted: boolean
  /** Part of the triplet group that fills this item's beat. */
  triplet: boolean
}

export interface Note extends ItemBase {
  kind: 'note'
  /** Held into the next item, which is then a tied continuation rather than a new note. */
  tiedToNext: boolean
  /** A sticking override, stored as for a right lead: Lead hand L mirrors it (ADR 0018). */
  override?: Hand
  /** The note's dynamic, a note mark: only a struck snare note carries one (ADR 0017). */
  dynamic?: Dynamic
  /** The note's grace notes, a note mark: only a struck snare note carries them (ADR 0017). */
  grace?: Grace
  /** The note's roll stroke, a note mark: only a struck snare note carries one (ADR 0017). */
  roll?: Roll
}

/**
 * A note's dynamic: an accent is played louder and drawn `>`, a ghost played soft and drawn in
 * parentheses. A note has one at most, so each replaces the other.
 */
export type Dynamic = 'accent' | 'ghost'

/**
 * A note's grace notes, played soft just ahead of it by the other hand: a flam is one, a drag two.
 * A note has one at most, so each replaces the other.
 */
export type Grace = 'flam' | 'drag'

/** How many grace notes each grace is: a flam's one and a drag's two. */
export const GRACE_NOTES: Record<Grace, number> = { flam: 1, drag: 2 }

/**
 * A note's roll stroke, played in its time by its own hand: a double is two strokes, the second
 * halfway through, and a buzz one buzzed stroke. A note has one at most, so each replaces the other.
 */
export type Roll = 'double' | 'buzz'

/** The marks the tool palette puts on a struck snare note (ADR 0017). */
export type Mark = Dynamic | Grace | Roll

/** The note field each mark is kept in: marks sharing a field replace each other. */
export const MARK_FIELD = {
  accent: 'dynamic',
  ghost: 'dynamic',
  flam: 'grace',
  drag: 'grace',
  double: 'roll',
  buzz: 'roll',
} as const satisfies Record<Mark, keyof Note>

export interface Rest extends ItemBase {
  kind: 'rest'
}

export type Item = Note | Rest

/** One measure: each row's items in order, each row adding up to the time signature's beats. */
export type Bar = Record<Row, Item[]>

/** First and last bar index, inclusive. */
export interface LoopRange {
  first: number
  last: number
}

/** The bars that loop: the loop range kept inside the exercise, or else every bar. */
export function loopBars(range: LoopRange | null, barCount: number): LoopRange {
  const end = barCount - 1
  if (!range) return { first: 0, last: end }
  const last = Math.min(range.last, end)
  return { first: Math.min(range.first, last), last }
}

/** Bar indexes as a drummer counts them, mid-sentence: "bar 2" or "bars 2–3". */
export function barRange(first: number, last: number): string {
  return first === last ? `bar ${first + 1}` : `bars ${first + 1}–${last + 1}`
}

/** The loop range as the header's chip reads it: "All bars", "Bar 2" or "Bars 2–3". */
export function loopLabel(range: LoopRange | null, barCount: number): string {
  if (!range) return 'All bars'
  const { first, last } = loopBars(range, barCount)
  const bars = barRange(first, last)
  return bars[0].toUpperCase() + bars.slice(1)
}

/** The practice settings every instrument has: the tempo and the loop. */
export interface SharedPracticeSettings {
  bpm: number
  /**
   * The Normal tempo preset, when it isn't the tempo itself: set the first time the tempo moves
   * from it, so Slow and Goal keep counting from it (see `tempoPresets`).
   */
  normalBpm?: number
  loopRange: LoopRange | null
}

/** A drum kit exercise's practice settings: the shared ones, the groove layer's and the swing. */
export interface PracticeSettings extends SharedPracticeSettings {
  pattern: PatternId
  bassDrum: BassDrum
  hihatFoot: HihatFoot
  /** The first eighth's share of the beat: 0.5 is straight, 2/3 is triplet swing. */
  swing: number
}

/** What an exercise is played on, and so what its bars hold. (`Instrument` in `schedule.ts` is a sound.) */
export type ExerciseInstrument = Exercise['instrument']

/** The instruments, in the order the Browser's switch offers them. */
export const INSTRUMENTS: readonly ExerciseInstrument[] = ['drum-kit', 'darbuka']

export const INSTRUMENT_NAME: Record<ExerciseInstrument, string> = { 'drum-kit': 'Drum kit', darbuka: 'Darbuka' }

/** What every exercise has, whatever it's played on: who it is, where it's filed and its history. */
interface ExerciseBase {
  id: string
  name: string
  schemaVersion: number
  leadHand: Hand
  /** Epoch milliseconds. */
  lastOpened: number
  /** The Library folder it's filed in, or null for none. */
  folderId: string | null
  /** The tempos it was played cleanly at, in the order logged; absent before the first. */
  cleanRuns?: CleanRun[]
}

/** An exercise on the drum kit: its two rows (ADR 0005), its sticking and its groove. */
export interface KitExercise extends ExerciseBase {
  instrument: 'drum-kit'
  bars: Bar[]
  /** Every bar has its beats; changed through the editor, so it can be undone. */
  timeSignature: TimeSignature
  sticking: StickingMode
  practice: PracticeSettings
}

/** A darbuka stroke by its printed letter: Dum in the centre, Tek and Ka on the rim. K is never a kick here. */
export type DarbukaStroke = 'D' | 'T' | 'K'

export const DARBUKA_STROKES: readonly DarbukaStroke[] = ['D', 'T', 'K']

/** Each stroke's name, for wherever its letter or its colour isn't enough. */
export const STROKE_NAME: Record<DarbukaStroke, string> = { D: 'Dum', T: 'Tek', K: 'Ka' }

/** One struck note of a darbuka bar, in sixteenths. */
export interface DarbukaAttack {
  stroke: DarbukaStroke
  /** Where in the bar it's struck, from 0. */
  position: number
  /** How long it's written to last: at least 1, up to the next attack or the barline at most. */
  length: number
}

/** One darbuka bar: its attacks in the order they're played, none for a silent bar. The gaps are its rests. */
export interface DarbukaBar {
  attacks: DarbukaAttack[]
}

/** The time signatures a darbuka exercise can be in, the same for all its bars. */
export type DarbukaTimeSignature = Extract<TimeSignature, '4/4' | '2/4'>

export const DARBUKA_TIME_SIGNATURES: readonly DarbukaTimeSignature[] = ['4/4', '2/4']

/** How many sixteenths a darbuka bar has: 16 in 4/4, 8 in 2/4. */
export function darbukaBarLength(timeSignature: DarbukaTimeSignature): number {
  return meter(timeSignature).beats * 4
}

/** How many ticks a darbuka bar's sixteenth lasts. */
export const TICKS_PER_SIXTEENTH = TICKS_PER_BEAT / 4

/** An exercise on the darbuka: one line of strokes, always played as it's written. */
export interface DarbukaExercise extends ExerciseBase {
  instrument: 'darbuka'
  bars: DarbukaBar[]
  timeSignature: DarbukaTimeSignature
  practice: SharedPracticeSettings
}

/** A stored exercise. Its instrument says which kind, so check that before reading its bars. */
export type Exercise = KitExercise | DarbukaExercise

/** Whether an exercise is the drum kit's, which is all the kit's editor, notation and player take. */
export function isKitExercise(exercise: Exercise): exercise is KitExercise {
  return exercise.instrument === 'drum-kit'
}

/** A Library folder: one level deep, holding exercises by their `folderId`. */
export interface Folder {
  id: string
  name: string
}

/** Settings kept per device rather than per exercise, and never exported. */
export interface DeviceSettings {
  countIn: boolean
  /** After each pass of the loop range (the call), the same bars again in silence, for the drummer to play back. */
  callAndResponse: boolean
  /** The click's volume, from 0 (silent) to MAX_VOLUME; 1 is its usual level. */
  clickVolume: number
  /** The exercise's volume, as for the click. */
  exerciseVolume: number
  /** The groove layer's volume, as for the click. */
  grooveVolume: number
  /** Silences the exercise, so the drummer can play the line over the click and the groove. */
  exerciseMuted: boolean
  /** Silences the click, so the drummer can keep time against the exercise or the groove alone. */
  clickMuted: boolean
  /** Silences the groove layer, as for the click. */
  grooveMuted: boolean
  /** The exercise open when the app was last used, reopened at launch. */
  lastOpenedId: string | null
  /** The exercise last open on each instrument, reopened when the drummer switches to it. */
  lastOpenedIds: Record<ExerciseInstrument, string | null>
  /** The library sidebar's tab: the drummer's own exercises, the built-in examples, the rudiments or the darbuka rhythms. */
  libraryTab: LibraryTab
  /** The Library folders shown collapsed on this device. */
  collapsedFolderIds: string[]
  /** The rudiment families shown open on this device; the rest are folded. */
  openRudimentFamilies: RudimentFamily[]
  /** The library sidebar is open, not a rail, in a wide window. */
  librarySidebarOpen: boolean
  /** The settings sidebar is open, not a rail, in a wide window. */
  settingsSidebarOpen: boolean
  /** The Inspector sections folded on this device. */
  inspectorCollapsedSections: string[]
  /** Light or dark, or `auto` to follow the device's own setting: the mode. Dark is the default (ADR 0020). */
  theme: Theme
  /** Practice or the Metronome, reopened on the desktop (ADR 0022). */
  screen: Screen
  /** The metronome's own settings, its BPM included: an exercise's tempo is never touched. */
  metronome: MetronomeSettings
  /** On a desktop, a short exercise grows, onto more lines if need be, to fill the notation card, centred in it. */
  fitNotation: boolean
  /** While an exercise plays, the notation card's corner counts the beats of the bar. */
  beatCount: boolean
  /** Flash a band on the first beat of each bar in Stand view. */
  standFlash: boolean
  /**
   * The version of the line the notation shows when the two differ: as played, or as written (ADR
   * 0016); or, on the desktop, as written with the limbs of the bar being played under it (a phone
   * shows that as played).
   */
  notationShows: NotationShows
}

/** The versions of an exercise's line the notation can show (ADR 0016), and the Limbs view. */
export type NotationShows = 'played' | 'written' | 'limbs'

export const NOTATION_SHOWS: readonly NotationShows[] = ['played', 'written', 'limbs']

/** The screens shared by the desktop and phone. Home is on the phone alone. */
export type Screen = 'practice' | 'metronome'

export const SCREENS: readonly Screen[] = ['practice', 'metronome']

/** The colour themes: `auto` follows the device's light or dark setting. */
export type Theme = 'auto' | 'light' | 'dark'

export const THEMES: readonly Theme[] = ['auto', 'light', 'dark']

/** The mode drawn: the setting, with `auto` resolved by the device's. */
export function drawnMode(theme: Theme, systemDark: boolean): 'light' | 'dark' {
  return theme === 'auto' ? (systemDark ? 'dark' : 'light') : theme
}

/**
 * Device settings as stored, over the defaults for any added since. A stored setting the app no
 * longer has (such as `vimKeys`, ADR 0009, or `look`, ADR 0020), a theme, screen or notation version it doesn't
 * have, a yes-or-no setting that isn't a boolean, or a list that isn't an array, is dropped.
 * The metronome is filled in setting by setting (see `metronomeSettingsFrom`), and the exercise last
 * open on each instrument one by one.
 */
export function deviceSettingsFrom(stored: Record<string, unknown> | undefined): DeviceSettings {
  const known = Object.entries(stored ?? {}).filter(
    ([key, value]) =>
      key in DEFAULT_DEVICE_SETTINGS &&
      (typeof DEFAULT_DEVICE_SETTINGS[key as keyof DeviceSettings] !== 'boolean' || typeof value === 'boolean') &&
      (!Array.isArray(DEFAULT_DEVICE_SETTINGS[key as keyof DeviceSettings]) || Array.isArray(value)) &&
      (key !== 'theme' || THEMES.includes(value as Theme)) &&
      (key !== 'libraryTab' || LIBRARY_TABS.includes(value as LibraryTab)) &&
      (key !== 'screen' || SCREENS.includes(value as Screen)) &&
      (key !== 'notationShows' || NOTATION_SHOWS.includes(value as NotationShows)),
  )
  return {
    ...DEFAULT_DEVICE_SETTINGS,
    ...Object.fromEntries(known),
    lastOpenedIds: lastOpenedIdsFrom(stored),
    metronome: metronomeSettingsFrom(stored?.metronome),
  }
}

/** Settings from before the darbuka have only the one last open, which was the kit's. */
function lastOpenedIdsFrom(stored: Record<string, unknown> | undefined): DeviceSettings['lastOpenedIds'] {
  const ids = stored?.lastOpenedIds ?? { 'drum-kit': stored?.lastOpenedId }
  const idOf = (instrument: ExerciseInstrument) => {
    const id: unknown = Object(ids)[instrument]
    return typeof id === 'string' ? id : null
  }
  return { 'drum-kit': idOf('drum-kit'), darbuka: idOf('darbuka') }
}

/** The Browser's collections, the darbuka's Rhythms among them, stored under the original libraryTab key. */
const LIBRARY_TABS = ['library', 'rudiments', 'examples', 'rhythms'] as const
export type LibraryTab = (typeof LIBRARY_TABS)[number]

export const DEFAULT_DEVICE_SETTINGS: DeviceSettings = {
  countIn: true,
  callAndResponse: false,
  clickVolume: 1,
  exerciseVolume: 1,
  grooveVolume: 1,
  exerciseMuted: false,
  clickMuted: false,
  grooveMuted: false,
  lastOpenedId: null,
  lastOpenedIds: { 'drum-kit': null, darbuka: null },
  libraryTab: 'library',
  collapsedFolderIds: [],
  openRudimentFamilies: [],
  librarySidebarOpen: true,
  settingsSidebarOpen: true,
  inspectorCollapsedSections: [],
  theme: 'dark',
  screen: 'practice',
  metronome: DEFAULT_METRONOME_SETTINGS,
  fitNotation: true,
  beatCount: true,
  standFlash: true,
  notationShows: 'played',
}

/** The device settings that are a playback layer's volume. */
export type VolumeSetting = 'clickVolume' | 'exerciseVolume' | 'grooveVolume'

const BASE_TICKS: Record<Duration, number> = { quarter: 12, eighth: 6, sixteenth: 3 }

/** How many ticks an item (or any value of a duration, dotted or not, triplet or not) lasts. */
export function itemTicks(item: Pick<Item, 'duration' | 'dotted' | 'triplet'>): number {
  const ticks = BASE_TICKS[item.duration] * (item.dotted ? 1.5 : 1)
  return item.triplet ? (ticks * 2) / 3 : ticks
}

/** A row's beats of quarter rests, four unless given another number. */
export function restItems(beats = 4): Item[] {
  return Array.from({ length: beats }, () => ({ kind: 'rest', duration: 'quarter', dotted: false, triplet: false }))
}

export function restBar(beats = 4): Bar {
  return { snare: restItems(beats), kick: restItems(beats) }
}

/** A new drum kit exercise always starts from the same fixed defaults, in the folder given (none by default). */
export function newExercise({ id, now, folderId = null }: { id: string; now: number; folderId?: string | null }): KitExercise {
  return {
    instrument: 'drum-kit',
    id,
    name: 'Untitled',
    schemaVersion: SCHEMA_VERSION,
    bars: [restBar()],
    timeSignature: '4/4',
    sticking: 'off',
    leadHand: 'R',
    practice: { bpm: 80, loopRange: null, pattern: 'off', bassDrum: 'off', hihatFoot: 'off', swing: MIN_SWING },
    lastOpened: now,
    folderId,
  }
}

/** A new darbuka exercise: one silent bar in the time signature chosen, which its bars then keep. */
export function newDarbukaExercise({
  id,
  now,
  timeSignature,
  folderId = null,
}: {
  id: string
  now: number
  timeSignature: DarbukaTimeSignature
  folderId?: string | null
}): DarbukaExercise {
  return {
    instrument: 'darbuka',
    id,
    name: 'Untitled',
    schemaVersion: SCHEMA_VERSION,
    bars: [{ attacks: [] }],
    timeSignature,
    leadHand: 'R',
    practice: { bpm: 90, loopRange: null },
    lastOpened: now,
    folderId,
  }
}

/** The exercise at a new tempo, kept inside the supported range. */
export function withBpm<E extends Exercise>(exercise: E, bpm: number): E {
  const { practice } = exercise
  if (clampBpm(bpm) === practice.bpm) return exercise
  // The tempo moving off Normal for the first time keeps Normal where it was.
  const normalBpm = practice.normalBpm ?? practice.bpm
  return { ...exercise, practice: { ...practice, bpm: clampBpm(bpm), normalBpm } }
}

/** The exercise with its Normal tempo preset set; a tempo at Normal moves with it, any other stays. */
export function withNormalBpm<E extends Exercise>(exercise: E, normalBpm: number): E {
  const { practice } = exercise
  const normal = clampBpm(normalBpm)
  const atNormal = practice.bpm === (practice.normalBpm ?? practice.bpm)
  return { ...exercise, practice: { ...practice, bpm: atNormal ? normal : practice.bpm, normalBpm: normal } }
}

/** The three one-tap tempos (after Darbuka Companion's Slow, Normal, Fast). */
export interface TempoPresets {
  /** 80% of Normal, to a whole BPM. */
  slow: number
  /** The exercise's own tempo. */
  normal: number
  /** The best clean run plus 4; Normal plus 4 before the first clean run. */
  goal: number
}

export type TempoPreset = keyof TempoPresets

/** An exercise's tempo presets, from its Normal tempo and its clean runs (a built-in's are kept apart, so they are passed in). */
export function tempoPresets(practice: Pick<SharedPracticeSettings, 'bpm' | 'normalBpm'>, cleanRuns: readonly { bpm: number }[]): TempoPresets {
  const normal = practice.normalBpm ?? practice.bpm
  const best = cleanRuns.length ? Math.max(...cleanRuns.map((run) => run.bpm)) : undefined
  return { slow: clampBpm(normal * 0.8), normal, goal: clampBpm((best ?? normal) + 4) }
}

/** The preset the tempo is at, Normal first where two are the same; none for a tempo set any other way. */
export function tempoPresetInUse(bpm: number, presets: TempoPresets): TempoPreset | null {
  return (['normal', 'slow', 'goal'] as const).find((preset) => presets[preset] === bpm) ?? null
}

/** Whether the swing feel is on: a swing amount above straight, which the notation writes as triplets (ADR 0006). */
export function swingOn(practice: PracticeSettings): boolean {
  return practice.swing > MIN_SWING
}

/**
 * Whether the exercise is played just as it is written: no pattern, no bass drum, no hi-hat foot,
 * and no swing (which compound time never has, ADR 0015). If not, the notation can show either
 * version (ADR 0016).
 */
export function playedAsWritten(practice: PracticeSettings, timeSignature: TimeSignature): boolean {
  const { pattern, bassDrum, hihatFoot } = practice
  return pattern === 'off' && bassDrum === 'off' && hihatFoot === 'off' && (!swingOn(practice) || meter(timeSignature).compound)
}

/** Keeps a swing amount inside the supported 50–75% range. */
export function clampSwing(swing: number): number {
  if (Number.isNaN(swing)) return MIN_SWING
  return Math.min(MAX_SWING, Math.max(MIN_SWING, swing))
}

/** The exercise with a new swing amount, kept inside the supported range. */
export function withSwing(exercise: KitExercise, swing: number): KitExercise {
  return { ...exercise, practice: { ...exercise.practice, swing: clampSwing(swing) } }
}

/** The swing amounts with names, in picker order; any other amount is a custom one. */
export const SWING_PRESETS = [
  { name: 'Straight', swing: MIN_SWING },
  { name: 'Triplet', swing: TRIPLET_SWING },
  { name: 'Dotted', swing: MAX_SWING },
] as const

export type SwingPreset = (typeof SWING_PRESETS)[number]

/** The preset a swing amount is (to within a millionth, so a stored 2/3 is still Triplet), or undefined for a custom amount. */
export function swingPreset(swing: number): SwingPreset | undefined {
  return SWING_PRESETS.find((preset) => Math.abs(preset.swing - swing) < 1e-6)
}

/**
 * The swing as a setting reads: its preset's name, or a custom amount to a tenth of a percent (as
 * it's typed). Compound time swings nothing (ADR 0015), so there it reads Off whatever is stored.
 */
export function swingLabel(swing: number, timeSignature: TimeSignature): string {
  if (meter(timeSignature).compound) return 'Off'
  return swingPreset(swing)?.name ?? `${Number((swing * 100).toFixed(1))}%`
}

/** The exercise with a bass drum setting, as it was if it already has that one. */
export function withBassDrum(exercise: KitExercise, bassDrum: BassDrum): KitExercise {
  if (bassDrum === exercise.practice.bassDrum) return exercise
  return { ...exercise, practice: { ...exercise.practice, bassDrum } }
}

/** The exercise with a hi-hat foot setting, as it was if it already has that one. */
export function withHihatFoot(exercise: KitExercise, hihatFoot: HihatFoot): KitExercise {
  if (hihatFoot === exercise.practice.hihatFoot) return exercise
  return { ...exercise, practice: { ...exercise.practice, hihatFoot } }
}

/** The exercise with a new loop range; `null` loops the whole exercise. */
export function withLoopRange<E extends Exercise>(exercise: E, loopRange: LoopRange | null): E {
  if (loopRange === exercise.practice.loopRange) return exercise
  return { ...exercise, practice: { ...exercise.practice, loopRange } }
}

/**
 * A click on a bar number loops just that bar. With `extend` (Shift+click) the range grows to take
 * the bar in, or loops just that bar when no range is set.
 */
export function loopAt<E extends Exercise>(exercise: E, bar: number, { extend = false } = {}): E {
  const range = exercise.practice.loopRange
  if (!extend || !range) return withLoopRange(exercise, { first: bar, last: bar })
  return withLoopRange(exercise, { first: Math.min(range.first, bar), last: Math.max(range.last, bar) })
}

/**
 * The loop picker's step for a chosen bar: the first bar chosen loops alone and waits for a second,
 * which extends the loop to it (`loopAt` with `extend`); a bar chosen after that starts again. `pick`
 * is the bar waiting for its second, if one is; `next` is the one after this choice.
 */
export function pickLoopBar(pick: number | null, bar: number): { extend: boolean; next: number | null } {
  return pick === null ? { extend: false, next: bar } : { extend: true, next: null }
}

/**
 * The L key's loop range: `bars` (the bar selection, or else the cursor bar), or the whole exercise
 * again (`null`) when just those bars already loop, so a second L lets the loop go.
 */
export function loopRangeForKey(range: LoopRange | null, bars: LoopRange): LoopRange | null {
  return range && range.first === bars.first && range.last === bars.last ? null : { first: bars.first, last: bars.last }
}

/** Whether a bar is in a set loop range. */
export function inLoopRange(range: LoopRange | null, bar: number): boolean {
  return range !== null && bar >= range.first && bar <= range.last
}

/** The loop range once `count` bars are inserted before bar `at`: it moves with its bars, or grows. */
export function loopRangeAfterInsert(range: LoopRange | null, at: number, count: number): LoopRange | null {
  if (!range) return null
  const moved = (bar: number) => (bar >= at ? bar + count : bar)
  return sameOrNew(range, moved(range.first), moved(range.last))
}

/**
 * The loop range once bars `first` to `last` are deleted: it moves with its bars, or shrinks. With
 * none of its bars left, the whole exercise loops again.
 */
export function loopRangeAfterDelete(range: LoopRange | null, first: number, last: number): LoopRange | null {
  if (!range) return null
  const count = last - first + 1
  const from = range.first < first ? range.first : Math.max(first, range.first - count)
  const to = range.last < first ? range.last : range.last > last ? range.last - count : first - 1
  return to < from ? null : sameOrNew(range, from, to)
}

/** The range itself when its bars are unchanged, so an unchanged exercise stays the same object. */
const sameOrNew = (range: LoopRange, first: number, last: number): LoopRange =>
  range.first === first && range.last === last ? range : { first, last }

/** The exercise with its loop range kept inside its bars, as it was if it already is. */
export function withLoopRangeInBars<E extends Exercise>(exercise: E): E {
  const range = exercise.practice.loopRange
  if (!range || range.last < exercise.bars.length) return exercise
  return withLoopRange(exercise, loopBars(range, exercise.bars.length))
}

/** Whether any row of any bar has a note. */
export function hasHits(exercise: KitExercise): boolean {
  return exercise.bars.some((bar) => ROWS.some((row) => bar[row].some((item) => item.kind === 'note')))
}
