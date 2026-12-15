// What the playback tests put in place of the browser's audio: an AudioContext whose clock only
// moves when told to, a Worker that ticks with it, and a fetch that serves the recordings. Every
// sound started is kept, with its file, its time and how loud it comes out.

import { vi } from 'vitest'
import type { DarbukaExercise } from '@/core'
import { newDarbukaExercise } from '@/core'

export const DARBUKA_FILES = ['darbuka/dum.wav', 'darbuka/tek.wav', 'darbuka/ka.wav']

const empty = newDarbukaExercise({ id: 'darbuka-line', now: 0, timeSignature: '2/4' })

/** A bar of 2/4 at 120 BPM, a second long: D on 1, held, T on the &, and K on the a, held to the barline. */
export const darbukaLine: DarbukaExercise = {
  ...empty,
  practice: { ...empty.practice, bpm: 120 },
  bars: [
    {
      attacks: [
        { stroke: 'D', position: 0, length: 2 },
        { stroke: 'T', position: 2, length: 1 },
        { stroke: 'K', position: 3, length: 5 },
      ],
    },
  ],
}

/** The fake recordings' sample rate: a sample is a millisecond, all the engine keeps before an onset. */
const SAMPLE_RATE = 1000
/** The silence before each fake recording's onset, in samples. */
const SILENCE = 5
const TICK = 0.025

/** A recording's samples are its own file name, after some silence, so a trimmed copy can still say which it is. */
class FakeBuffer {
  readonly numberOfChannels = 1
  readonly sampleRate = SAMPLE_RATE
  readonly data: Float32Array
  constructor(readonly length: number) {
    this.data = new Float32Array(length)
  }
  getChannelData = () => this.data
  copyToChannel = (data: Float32Array) => this.data.set(data)
  get file() {
    return String.fromCharCode(...this.data.filter((v) => v > 0).map((v) => v * 256))
  }
}

class FakeParam {
  constructor(
    private ctx: FakeContext,
    public value: number,
  ) {}
  /** Only what has been reached by now counts: a fade still to come changes nothing yet. */
  setTargetAtTime = (value: number, time: number) => void (time <= this.ctx.currentTime && (this.value = value))
  setValueAtTime = () => {}
  exponentialRampToValueAtTime = () => {}
}

class FakeNode {
  to?: FakeNode
  constructor(protected ctx: FakeContext) {}
  connect<T extends FakeNode>(to: T): T {
    this.to = to
    return to
  }
  disconnect = () => {}
}

class FakeGain extends FakeNode {
  gain = new FakeParam(this.ctx, 1)
}

/** An oscillator or a buffer source: a click or a recording. */
class FakeSource extends FakeNode {
  onended: (() => void) | null = null
  buffer?: FakeBuffer
  frequency = new FakeParam(this.ctx, 0)
  start = (when: number) => void this.ctx.sounds.push({ node: this, when })
  stop = (when?: number) => {
    if (when === undefined) this.ctx.sounds.splice(0, Infinity, ...this.ctx.sounds.filter((s) => s.node !== this || s.when <= this.ctx.currentTime))
  }
}

interface Started {
  node: FakeSource
  when: number
}

class FakeContext {
  state = 'suspended'
  destination = new FakeNode(this)
  constructor(
    private clock: { now: number },
    readonly sounds: Started[],
  ) {}
  get currentTime() {
    return this.clock.now
  }
  getOutputTimestamp = () => ({ contextTime: 0, performanceTime: 0 })
  resume = async (): Promise<void> => void (this.state = 'running')
  close = async () => void (this.state = 'closed')
  createGain = () => new FakeGain(this)
  createOscillator = () => new FakeSource(this)
  createBufferSource = () => new FakeSource(this)
  createBuffer = (_channels: number, length: number) => new FakeBuffer(length)
  decodeAudioData = async (data: ArrayBuffer) => {
    const file = new TextDecoder().decode(data)
    if (!file) throw new DOMException('Unable to decode audio data', 'EncodingError')
    const buffer = new FakeBuffer(SILENCE + file.length)
    buffer.data.set([...file].map((c) => c.charCodeAt(0) / 256), SILENCE)
    return buffer
  }
}

/** Puts the fake audio in place of the browser's, for one test, with every recording there to load. */
export function fakeAudio() {
  const clock = { now: 0 }
  const sounds: Started[] = []
  const contexts: FakeContext[] = []
  const workers: FakeWorker[] = []
  const requests: string[] = []
  const missing = new Set<string>()
  const undecodable = new Set<string>()
  let stall: Promise<undefined> | undefined
  let held: { path: string; gate: Promise<void> } | undefined

  class FakeWorker {
    onmessage?: () => void
    running = false
    constructor() {
      workers.push(this)
    }
    postMessage = (message: 'start' | 'stop') => void (this.running = message === 'start')
  }

  vi.stubGlobal('Worker', FakeWorker)
  vi.stubGlobal('navigator', {})
  vi.stubGlobal(
    'AudioContext',
    class extends FakeContext {
      constructor() {
        super(clock, sounds)
        const waiting = stall
        if (waiting) this.resume = () => waiting
        stall = undefined
        contexts.push(this)
      }
    },
  )
  vi.stubGlobal('fetch', async (url: string) => {
    const file = url.slice(import.meta.env.BASE_URL.length)
    requests.push(file)
    if (held && file.startsWith(held.path)) await held.gate
    if (missing.has(file)) return new Response(null, { status: 404 })
    return new Response(undecodable.has(file) ? '' : file)
  })

  return {
    /** The files asked for so far, in order. */
    requests,
    /** Files the server answers with a 404, and ones that come back as no audio at all. */
    missing,
    undecodable,
    /** The contexts made so far; setting one's `state` stops it as the system would. */
    contexts,
    /** Has the next context made never resume, until told to fail. */
    stallNextContext() {
      let fail = () => {}
      stall = new Promise((_, reject) => (fail = () => reject(new DOMException('The context was closed', 'InvalidStateError'))))
      return { fail: () => fail() }
    },
    /** Holds back the files under a path, until the function returned lets them through. */
    hold(path: string): () => Promise<void> {
      let release = () => {}
      held = { path, gate: new Promise((resolve) => (release = resolve)) }
      return async () => {
        held = undefined
        release()
        await settled()
      }
    },
    /** Moves the clock on, with the worker's ticks along the way. */
    advance(seconds: number) {
      const end = clock.now + seconds
      while (clock.now < end - TICK / 2) {
        clock.now += TICK
        for (const worker of workers) if (worker.running) worker.onmessage?.()
      }
    },
    /**
     * The sounds that come out, in the order started: `click` or the recording's file, when it
     * starts and how loud it is by the time it reaches the speakers. One stopped before its time,
     * or muted as things are now, isn't heard.
     */
    heard() {
      return sounds.flatMap(({ node, when }) => {
        let level = 1
        for (let to = node.to; to; to = to.to) if (to instanceof FakeGain) level *= to.gain.value
        return level > 0 ? [{ sound: node.buffer?.file ?? 'click', when: Math.round(when * 1e6) / 1e6, level }] : []
      })
    },
    /** What's heard, with no clicks: the recordings alone. */
    recordings() {
      return this.heard().filter(({ sound }) => sound !== 'click')
    },
    /** Forgets what has been started so far. */
    clear: () => void sounds.splice(0),
    /** How long the silence kept before each recording's onset is, in seconds. */
    leadIns: () => sounds.flatMap(({ node }) => (node.buffer ? [node.buffer.data.findIndex((v) => v > 0) / SAMPLE_RATE] : [])),
  }
}

export type FakeAudio = ReturnType<typeof fakeAudio>

/** Lets everything waiting on a promise carry on. */
export const settled = () => new Promise<void>((resolve) => setTimeout(resolve))
