// The playback engine: a thin Web Audio layer over the core's `schedule` and `metronomeSchedule`.
// A Worker tick every 25 ms asks the core for the next 100 ms of events and starts each sound on
// the audio clock, so timing is sample-accurate however late the tick itself runs. It plays one
// source at a time, the exercise or the metronome: starting one stops the other.

import type {
  BeatLevel,
  DarbukaSound,
  DarbukaStroke,
  DeviceSettings,
  Exercise,
  ExerciseInstrument,
  Instrument,
  Layer,
  MetronomeSettings,
  MetronomeSound,
  PlayPosition,
  Playhead,
  ScheduleResult,
  ScheduledEvent,
  TimelineEntry,
  TempoChange,
} from '@/core'
import {
  STROKE_SOUND,
  clickHeard,
  heardRampBpmAt,
  layerLevels,
  metronomeClickGain,
  metronomeSchedule,
  pickStroke,
  beatProgressAt,
  playheadAt,
  recordEvents,
  resumePosition,
  schedule,
  strokeGain,
  trimTimeline,
} from '@/core'

const LOOKAHEAD = 0.1
/** Head start for the first event, so it isn't late before the first tick has run. */
const START_DELAY = 0.05
/**
 * Seconds the drummer hears a sound after the output clock says it played. The playhead is
 * drawn this much later. Zero unless the playhead turns out to drift on the user's laptop.
 */
const HIGHLIGHT_LATENCY = 0

/**
 * The gain each layer feeds into the master at its usual level, scaled by the device volumes. The
 * ride sample is about 11 dB quieter than the snare (roughly K-weighted, over the first 400 ms), so
 * the groove is raised that much to sit level with the snare.
 */
const LAYER_GAIN: Record<Layer, number> = { click: 0.6, exercise: 0.9, groove: 3.5 }

/** Seconds a volume change takes to settle, so a slider drag doesn't crackle. */
const VOLUME_SMOOTHING = 0.02

/** Virtuosity's snare-center velocity layers from `from` to `to`, a band of nearby loudness. */
const snareCenter = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `oh_snare_center_vl${from + i}`)

/** What a kit sample set is played for: an instrument, the snare's accent, ghost or grace band, or its buzz strokes. */
type KitSound = Exclude<Instrument, 'click' | DarbukaSound> | 'snareAccent' | 'snareGhost' | 'snareGrace' | 'snareBuzz'
type Sound = KitSound | DarbukaSound

/** The recordings a sound is played from, at a fixed velocity. */
interface SampleSet {
  files: string[]
  velocity: number
  hold?: number
  varied?: true
}

/** A ghosted buzz's level, about 6 dB down: the buzz articulation has only three layers, none soft enough. */
const GHOST_BUZZ_GAIN = 0.5

/**
 * Virtuosity Drums one-shots for each kit piece, at a fixed velocity. The snare's are bands of
 * nearby velocity layers (it has no round robins), normal, accent, ghost and grace, and its buzz strokes (ADR 0017), each stroke picked
 * at random from its band, never the last one, and varied ±1 dB (`varied`), so a run of fast singles
 * doesn't machine-gun. The others play their round robins in turn.
 *
 * The overhead mics barely pick up the bass drum: its samples are about 20 dB (vl2) and 31 dB
 * (vl1) quieter than the snare's (RMS over the first 400 ms). So the kick is raised 20 dB to sit level
 * with the snare, and the feathered kick, already raised with the groove layer, sits about 10 dB
 * under it: soft, but heard. Raised that much, the kick's room tail (two seconds, only about 17 dB
 * down at 300 ms) booms into the next hits, so it is faded out after `hold` seconds.
 */
const KIT_SAMPLES: Record<KitSound, SampleSet> = {
  snare: { files: snareCenter(13, 17), velocity: 1, varied: true },
  snareAccent: { files: snareCenter(24, 30), velocity: 1, varied: true },
  snareGhost: { files: snareCenter(5, 9), velocity: 1, varied: true },
  snareGrace: { files: snareCenter(8, 12), velocity: 1, varied: true },
  snareBuzz: { files: ['oh_snare_buzz_vl4', 'oh_snare_buzz_vl7', 'oh_snare_buzz_vl10'], velocity: 1, varied: true },
  kick: { files: ['oh_kick_snoff_vl2_rr1', 'oh_kick_snoff_vl2_rr2'], velocity: 10, hold: 0.06 },
  kickFeathered: { files: ['oh_kick_snoff_vl1_rr1', 'oh_kick_snoff_vl1_rr2'], velocity: 2.8 },
  ride: { files: ['oh_ride_ride_vl2_rr1', 'oh_ride_ride_vl2_rr2'], velocity: 0.85 },
  rideBell: { files: ['oh_ride_bell_vl2_rr1'], velocity: 0.85 },
  hihatClosed: { files: ['oh_hh_closed_vl2_rr1', 'oh_hh_closed_vl3_rr1'], velocity: 0.8 },
  hihatPedal: { files: ['oh_hh_pedal_vl2_rr1', 'oh_hh_pedal_vl2_rr2'], velocity: 0.9 },
}

/**
 * One take of each darbuka stroke (see public/darbuka/CREDITS.txt), rung out in full however short
 * the note is written. They were recorded far louder than the kit: over their first 400 ms the Dum
 * is at -21.5 dB, the Tek at -23.0 and the Ka at -23.1, and the snare's normal band averages -38.7
 * (RMS). So each is lowered by the difference, to sit level with the kit's line against the click.
 * Their peaks, all -3 dB, come down to about -19, so strokes ringing over each other don't clip.
 */
const DARBUKA_SAMPLES: Record<DarbukaSound, SampleSet> = {
  dum: { files: ['dum'], velocity: 0.14 },
  tek: { files: ['tek'], velocity: 0.165 },
  ka: { files: ['ka'], velocity: 0.165 },
}

const SAMPLES: Record<Sound, SampleSet> = { ...KIT_SAMPLES, ...DARBUKA_SAMPLES }

/**
 * What the engine plays, read on every tick so edits, tempo and settings changes apply while
 * playing: the open exercise with the device's mix, or the metronome with its own settings. Only the
 * recordings of the instrument it starts on are loaded, so stop before going to another.
 */
export type PlaybackSource =
  | { kind: 'exercise'; exercise: Exercise; device: DeviceSettings }
  | { kind: 'metronome'; metronome: MetronomeSettings }

/** The metronome plays on the click layer alone, at its usual level: its own volumes set how loud. */
const METRONOME_LAYERS: Record<Layer, number> = { click: 1, exercise: 0, groove: 0 }

interface Audio {
  ctx: AudioContext
  layers: Record<Layer, GainNode>
}

let audio: Audio | undefined
/** The recordings loaded, by file. They outlast the context that decoded them. */
const buffers = new Map<string, AudioBuffer>()
/** Each instrument's load, under way or done. */
const loads = new Map<ExerciseInstrument, Promise<void>>()
let worker: Worker | undefined
/** Bumped by every start, stop and preview, so one still loading samples knows it was cancelled. */
let generation = 0
/** The first position not yet scheduled, and the audio-clock time it falls at. */
let cursor: { position: PlayPosition | 'start'; time: number } | undefined
/** What is playing, or starting. */
let read: (() => PlaybackSource) | undefined
const sources = new Set<AudioScheduledSourceNode>()
/** Every event scheduled and not yet long past, on the audio clock, for the playhead. */
let timeline: TimelineEntry[] = []
/** Only needed until the first full beat after a manual Ramp takeover is heard. */
let tempoChanges: TempoChange[] = []
/** The file each sound last played, so the next stroke can move on from it. */
const lastFile = new Map<Sound, number>()
/** The gain each layer was last set to. */
const gainTargets: Record<Layer, number> = { ...LAYER_GAIN }

/**
 * Starts playing a source, stopping whatever was playing: an exercise from the count-in, or from
 * `from` to resume after a pause; the metronome from its first beat. Call it from a user gesture
 * (a click or key press), so the browser lets audio start. Resolves once the first sounds are
 * scheduled, or once it's ready if it was cancelled meanwhile; rejects only if it fails while it is
 * still the one wanted, so a late failure says nothing about a newer start.
 */
export async function startPlayback(input: () => PlaybackSource, from: PlayPosition | 'start' = 'start'): Promise<void> {
  stopPlayback()
  const mine = generation
  read = input
  const source = input()
  try {
    // The metronome loads the kit's, ready for Practice.
    await readyAudio(source.kind === 'exercise' ? source.exercise.instrument : 'drum-kit')
  } catch (error) {
    if (mine !== generation) return
    stopPlayback()
    throw error
  }
  if (mine !== generation || !audio) return
  cursor = { position: from, time: audio.ctx.currentTime + START_DELAY }
  worker ??= createTicker()
  worker.postMessage('start')
  tick()
}

/** Stops playback at once, cancelling every sound already scheduled. */
export function stopPlayback(): void {
  generation++
  worker?.postMessage('stop')
  read = undefined
  cursor = undefined
  timeline = []
  tempoChanges = []
  for (const source of sources) {
    source.onended = null
    source.stop()
    source.disconnect()
  }
  sources.clear()
}

/**
 * Plays one accented click of the metronome's sound, so a sound picked while nothing plays is
 * heard at once. While anything plays it does nothing: the metronome's next click is the sound. Call it
 * from a user gesture.
 */
export function previewMetronomeSound(metronome: MetronomeSettings): Promise<void> {
  return preview('drum-kit', METRONOME_LAYERS, (audio, when) => CLICK_SOUNDS[metronome.sound](audio, when, 'high', metronomeClickGain('accent', metronome)))
}

/**
 * Plays one darbuka stroke, to audition it or as it's picked, unless something is playing. It is
 * heard as the exercise's line would be, at its volume, and not at all with the line muted: mute
 * means no strokes, wherever they come from. Call it from a user gesture.
 */
export function previewStroke(stroke: DarbukaStroke, device: DeviceSettings): Promise<void> {
  const sound = STROKE_SOUND[stroke]
  return preview('darbuka', layerLevels(device), (audio, when) => [sample(audio, when, sound, SAMPLES[sound].velocity, audio.layers.exercise)])
}

/** Plays one sound if nothing is playing or starting. A start, a stop or another preview while it loads drops it. */
async function preview(
  instrument: ExerciseInstrument,
  levels: Record<Layer, number>,
  start: (audio: Audio, when: number) => AudioScheduledSourceNode[],
): Promise<void> {
  if (read) return
  const mine = ++generation
  const current = await readyAudio(instrument)
  if (mine !== generation) return
  setLevels(current, levels)
  keep(start(current, current.ctx.currentTime + START_DELAY))
}

/**
 * Stops playback like `stopPlayback`, and returns where to resume: the first sound not yet heard.
 * Undefined if nothing had been scheduled yet.
 */
export function pausePlayback(): PlayPosition | undefined {
  const position = audio && cursor ? resumePosition(timeline, heardTime(audio.ctx)) ?? cursor.position : undefined
  stopPlayback()
  return position === 'start' ? undefined : position
}

/**
 * Where playback is now, by what the drummer hears rather than what is scheduled: the position
 * and the latest hit on the staff. For the metronome, `metronomeBeat` of the position is the beat
 * to light. Undefined when stopped, and during the head start before the first sound.
 */
export function playhead(): Playhead | undefined {
  if (!audio || !cursor) return undefined
  return playheadAt(timeline, heardTime(audio.ctx))
}

/** Follow the heard tempo through a Ramp or hold. A manual change takes over immediately. */
export function heardRampBpm(): number | undefined {
  if (!audio || !cursor) return undefined
  return heardRampBpmAt(timeline, heardTime(audio.ctx), tempoChanges)
}

/** A manual edit can pick the saved start itself. Drop the running interval even in that case. */
export function cancelRamp(bpm: number): void {
  if (!cursor || cursor.position === 'start') return
  if (!cursor.position.ramp && !timeline.some((entry) => entry.position.ramp)) return
  if (tempoChanges.at(-1)?.time === cursor.time) tempoChanges.pop()
  tempoChanges.push({ time: cursor.time, tick: cursor.position.tick, bpm })
  cursor.position = { ...cursor.position }
  delete cursor.position.ramp
}

/**
 * How far through the beat heard the metronome is, timed from the audio clock like the playhead:
 * the beat heard and the share of it since, a beat lasting 60 / BPM. Undefined when stopped.
 */
export function beatProgress(bpm: number): ReturnType<typeof beatProgressAt> {
  if (!audio || !cursor) return undefined
  return beatProgressAt(timeline, heardTime(audio.ctx), 60 / bpm, tempoChanges)
}

/** The audio-clock time of the sound reaching the speakers now. */
function heardTime(ctx: AudioContext): number {
  const { contextTime, performanceTime } = ctx.getOutputTimestamp()
  // Some browsers report no output timestamp until the output has started.
  const output = contextTime && performanceTime
    ? contextTime + (performance.now() - performanceTime) / 1000
    : ctx.currentTime - (ctx.baseLatency || 0) - (ctx.outputLatency || 0)
  return output - HIGHLIGHT_LATENCY
}

/**
 * Whether playback is meant to be running but the system has stopped the audio: on iOS, leaving
 * the app interrupts the page's audio context.
 */
export function audioInterrupted(): boolean {
  return cursor !== undefined && audio !== undefined && audio.ctx.state !== 'running'
}

/**
 * The audio context, running, with an instrument's samples loaded: made on first use. A context that
 * isn't running once it has been started was stopped by the system (on iOS, by leaving the app), and
 * its resume() may wait for good, so a fresh one is made, here in the Play gesture.
 */
async function readyAudio(instrument: ExerciseInstrument): Promise<Audio> {
  playThroughSilentSwitch()
  if (audio && audio.ctx.state !== 'running') {
    audio.ctx.close().catch(() => {})
    audio = createAudio()
  }
  const ready = (audio ??= createAudio())
  await Promise.all([ready.ctx.resume(), loadRecordings(instrument)])
  return ready
}

/**
 * Loads an instrument's recordings, apart from the other's so a missing file silences only its own.
 * They're loaded once: while they load every caller waits for the same load, and after a failure
 * the next call tries again.
 */
export function loadRecordings(instrument: ExerciseInstrument): Promise<void> {
  audio ??= createAudio()
  const current = loads.get(instrument)
  if (current) return current
  const load = loadSamples(instrument).catch((error) => {
    loads.delete(instrument)
    throw error
  })
  loads.set(instrument, load)
  return load
}

function createAudio(): Audio {
  const ctx = new AudioContext({ latencyHint: 'interactive' })
  const master = ctx.createGain()
  master.connect(ctx.destination)
  const layers = Object.fromEntries(
    Object.entries(LAYER_GAIN).map(([layer, value]) => {
      const gain = ctx.createGain()
      gain.gain.value = value
      gain.connect(master)
      return [layer, gain]
    }),
  ) as Record<Layer, GainNode>
  Object.assign(gainTargets, LAYER_GAIN) // a new context starts unmuted, whatever the last one was set to
  return { ctx, layers }
}

/**
 * On iOS, Web Audio is muted by the silent switch unless the page's audio session is "playback",
 * like a music app. Set in each Play gesture, before the audio context starts or resumes; browsers
 * without the API skip it.
 */
function playThroughSilentSwitch(): void {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
  if (session) session.type = 'playback'
}

async function loadSamples(instrument: ExerciseInstrument): Promise<void> {
  const [sets, path] = instrument === 'darbuka' ? [DARBUKA_SAMPLES, (file: string) => `darbuka/${file}.wav`] : [KIT_SAMPLES, (file: string) => `samples/${file}.flac`]
  await Promise.all(Object.values(sets).flatMap(({ files }) => files.map((file) => loadSample(file, path(file)))))
}

/** Fetches and decodes one sample into the buffers, trimmed to its onset. */
async function loadSample(file: string, path: string): Promise<void> {
  const response = await fetch(`${import.meta.env.BASE_URL}${path}`)
  if (!response.ok) throw new Error(`Could not load the ${file} sample (${response.status})`)
  const data = await response.arrayBuffer()
  const { ctx } = audio! // the one in use now, if it was replaced while the file loaded
  buffers.set(file, trimOnset(ctx, await ctx.decodeAudioData(data)))
}

/** Cuts the silence before a sample's onset, so it sounds exactly when it is started. */
function trimOnset(ctx: AudioContext, buffer: AudioBuffer): AudioBuffer {
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c))
  let peak = 0
  for (const data of channels) for (const v of data) peak = Math.max(peak, Math.abs(v))
  const threshold = peak * 0.01
  let onset = 0
  while (onset < buffer.length && channels.every((data) => Math.abs(data[onset]) <= threshold)) onset++
  // Keep about a millisecond before the threshold crossing, so the attack isn't clipped.
  const start = Math.max(0, onset - Math.round(buffer.sampleRate * 0.001))
  const trimmed = ctx.createBuffer(buffer.numberOfChannels, buffer.length - start, buffer.sampleRate)
  channels.forEach((data, c) => trimmed.copyToChannel(data.subarray(start), c))
  return trimmed
}

function createTicker(): Worker {
  const ticker = new Worker(new URL('./ticker.worker.ts', import.meta.url), { type: 'module' })
  ticker.onmessage = tick
  return ticker
}

/** Schedules everything between the cursor and the lookahead horizon. */
function tick(): void {
  if (!audio || !cursor || !read) return
  const source = read()
  const now = audio.ctx.currentTime
  setLevels(audio, source.kind === 'exercise' ? layerLevels(source.device) : METRONOME_LAYERS)
  // After a stall longer than the lookahead, carry on from now rather than play the missed
  // events all at once: the music pauses for the stall but stays in time afterwards.
  if (cursor.time < now) cursor = { ...cursor, time: now + START_DELAY }
  const horizon = now + LOOKAHEAD
  const result = scheduleSource(source, cursor.position, horizon - cursor.time)
  timeline = trimTimeline(timeline, heardTime(audio.ctx))
  if (tempoChanges.length && timeline.length) tempoChanges = tempoChanges.filter((change) => change.time > timeline[0].time)
  for (const event of result.events) keep(startSounds(audio, cursor.time + event.time, event, source))
  timeline = recordEvents(timeline, result.events, cursor.time)
  cursor = { position: result.next, time: cursor.time + result.nextTime }
}

/** The source's events for one window: the exercise's schedule or the metronome's. */
function scheduleSource(source: PlaybackSource, from: PlayPosition | 'start', window: number): ScheduleResult {
  if (source.kind === 'metronome') return metronomeSchedule(source.metronome, from, window)
  return schedule(source.exercise, source.exercise.practice, source.device, from, window)
}

/** Sets each layer's gain to its level, so slider moves apply while playing. */
function setLevels({ ctx, layers }: Audio, levels: Record<Layer, number>): void {
  for (const layer of Object.keys(layers) as Layer[]) {
    const target = LAYER_GAIN[layer] * levels[layer]
    if (gainTargets[layer] === target) continue
    gainTargets[layer] = target
    layers[layer].gain.setTargetAtTime(target, ctx.currentTime, VOLUME_SMOOTHING / 3)
  }
}

/** Keeps sounds just started until they end, so a stop can cut them off. */
function keep(nodes: AudioScheduledSourceNode[]): void {
  for (const node of nodes) {
    sources.add(node)
    node.onended = () => {
      sources.delete(node)
      node.disconnect()
    }
  }
}

/** Starts an event's sounds, returning their nodes: none for an Off beat. */
function startSounds(audio: Audio, when: number, event: ScheduledEvent, playing: PlaybackSource): AudioScheduledSourceNode[] {
  if (event.instrument !== 'click') {
    const sound =
      event.instrument !== 'snare'
        ? event.instrument
        : event.grace
          ? 'snareGrace'
          : event.buzz
            ? 'snareBuzz'
            : event.accent
              ? 'snareAccent'
              : event.ghost
                ? 'snareGhost'
                : 'snare'
    const { velocity } = SAMPLES[sound]
    const ghostBuzz = event.buzz && event.ghost ? GHOST_BUZZ_GAIN : 1
    return [sample(audio, when, sound, velocity * ghostBuzz * (event.velocity ?? 1), audio.layers[event.kind])]
  }
  if (playing.kind === 'exercise') {
    if (!clickHeard(event, playing.device)) return []
    return beep(audio, when, event.accent ? 'high' : 'mid', event.accent ? 0.9 : 0.55)
  }
  const level = event.level ?? 'normal'
  const gain = metronomeClickGain(level, playing.metronome)
  if (gain <= 0) return []
  return CLICK_SOUNDS[playing.metronome.sound](audio, when, CLICK_PITCH[level], gain)
}

/**
 * A click's pitch (on the synthesized sounds): Accent and Normal high, as accented hits; Soft low,
 * the same click as a subdivision's.
 */
type Pitch = 'high' | 'mid' | 'low'

const CLICK_PITCH: Record<BeatLevel | 'subdivision', Pitch> = {
  accent: 'high',
  normal: 'high',
  soft: 'low',
  off: 'mid',
  subdivision: 'low',
}

/**
 * One of the metronome's sounds: plays a click at a pitch and a gain (1 is an accent at the beats'
 * usual volume) into the click layer.
 */
type ClickSound = (audio: Audio, when: number, pitch: Pitch, gain: number) => AudioScheduledSourceNode[]

const CLICK_SOUNDS: Record<MetronomeSound, ClickSound> = {
  beep: (audio, when, pitch, gain) => beep(audio, when, pitch, 0.9 * gain),
  woodBlock,
}

/** Seconds a held sample takes to fade by about 9 dB (one time constant), and when it is cut off. */
const FADE = 0.04
const FADE_END = 0.25

/** A short synthesized beep: the exercise's click, and the metronome's Beep. */
function beep({ ctx, layers }: Audio, when: number, pitch: Pitch, peak: number): AudioScheduledSourceNode[] {
  const osc = ctx.createOscillator()
  osc.frequency.value = { high: 1800, mid: 1200, low: 900 }[pitch]
  osc.connect(strike(ctx, when, peak, 0.04)).connect(layers.click)
  osc.start(when)
  osc.stop(when + 0.05)
  return [osc]
}

/** A wood block: a sine that drops a little in pitch as it starts, with a short hollow decay. */
function woodBlock({ ctx, layers }: Audio, when: number, pitch: Pitch, gain: number): AudioScheduledSourceNode[] {
  const frequency = { high: 1250, mid: 950, low: 760 }[pitch]
  const osc = ctx.createOscillator()
  osc.frequency.setValueAtTime(frequency * 1.06, when)
  osc.frequency.exponentialRampToValueAtTime(frequency, when + 0.015)
  osc.connect(strike(ctx, when, 0.9 * gain, 0.07)).connect(layers.click)
  osc.start(when)
  osc.stop(when + 0.08)
  return [osc]
}

/** A struck envelope: up to `peak` in a millisecond, then an exponential fall to silence by `decay` seconds. */
function strike(ctx: AudioContext, when: number, peak: number, decay: number): GainNode {
  const envelope = ctx.createGain()
  envelope.gain.setValueAtTime(0.0001, when)
  envelope.gain.exponentialRampToValueAtTime(peak, when + 0.001)
  envelope.gain.exponentialRampToValueAtTime(0.0001, when + decay)
  return envelope
}

function sample(
  { ctx }: Audio,
  when: number,
  sound: Sound,
  level: number,
  layer: GainNode,
): AudioScheduledSourceNode {
  const { files, hold, varied } = SAMPLES[sound]
  const last = lastFile.get(sound)
  const file = varied ? pickStroke(files.length, last, Math.random()) : ((last ?? -1) + 1) % files.length
  lastFile.set(sound, file)
  const source = ctx.createBufferSource()
  source.buffer = buffers.get(files[file])!
  const gain = ctx.createGain()
  gain.gain.value = varied ? level * strokeGain(Math.random()) : level
  source.connect(gain).connect(layer)
  source.start(when)
  if (hold !== undefined) {
    gain.gain.setTargetAtTime(0, when + hold, FADE)
    source.stop(when + hold + FADE_END)
  }
  return source
}
