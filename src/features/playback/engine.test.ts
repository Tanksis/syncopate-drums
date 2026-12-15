import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DeviceSettings, KitExercise } from '@/core'
import { DEFAULT_DEVICE_SETTINGS, DEFAULT_METRONOME_SETTINGS, rhythmExercises, rudimentExercises } from '@/core'
import type { PlaybackSource } from './engine'
import type { FakeAudio } from './fakeAudio'
import { DARBUKA_FILES, darbukaLine, fakeAudio, settled } from './fakeAudio'

/** Straight in, with no count-in. */
const DEVICE: DeviceSettings = { ...DEFAULT_DEVICE_SETTINGS, countIn: false }
const KIT_LINE: KitExercise = rudimentExercises()[0]

let audio: FakeAudio
let engine: typeof import('./engine')
/** The device's settings now: a test changes them as a mute or a slider does. */
let device: DeviceSettings

beforeEach(async () => {
  audio = fakeAudio()
  device = DEVICE
  vi.resetModules() // the engine keeps its context and recordings for as long as the page is open
  engine = await import('./engine')
})

afterEach(() => vi.unstubAllGlobals())

const darbuka = (): PlaybackSource => ({ kind: 'exercise', exercise: darbukaLine, device })
const kit = (): PlaybackSource => ({ kind: 'exercise', exercise: KIT_LINE, device })
const metronome = (): PlaybackSource => ({ kind: 'metronome', metronome: DEFAULT_METRONOME_SETTINGS })

/** What's heard, as file (or `click`) and time. */
const heard = () => audio.heard().map(({ sound, when }) => [sound, when])
const strokes = () => heard().filter(([sound]) => sound !== 'click')
const clickTimes = () => audio.heard().flatMap(({ sound, when }) => (sound === 'click' ? [when] : []))
/** How loud each recording comes out. */
const levels = () => Object.fromEntries(audio.recordings().map(({ sound, level }) => [sound, level]))

/** The line's strokes with a pass starting at each of these seconds, after the engine's head start of 0.05. */
const lineAt = (...seconds: number[]) =>
  seconds.flatMap((s) => [
    ['darbuka/dum.wav', s + 0.05],
    ['darbuka/tek.wav', s + 0.3],
    ['darbuka/ka.wav', s + 0.425],
  ])

describe('a darbuka exercise', () => {
  it('starts each stroke once, at its time with its attack kept, and nothing for a hold', async () => {
    await engine.startPlayback(darbuka)
    audio.advance(0.9)
    expect(strokes()).toEqual(lineAt(0))
    expect(audio.leadIns()).toEqual([0.001, 0.001, 0.001])
  })

  it('plays Malfuf on sixteenths 1, 4 and 7', async () => {
    const malfuf = rhythmExercises().find((r) => r.name === 'Malfuf')!
    const at120 = { ...malfuf, practice: { ...malfuf.practice, bpm: 120 } }
    await engine.startPlayback(() => ({ kind: 'exercise', exercise: at120, device }))
    audio.advance(0.9)
    expect(strokes()).toEqual([
      ['darbuka/dum.wav', 0.05],
      ['darbuka/tek.wav', 0.425],
      ['darbuka/tek.wav', 0.8],
    ])
  })

  it('plays over the click, after the count-in', async () => {
    device = { ...DEVICE, countIn: true }
    await engine.startPlayback(darbuka)
    audio.advance(1.9)
    expect(clickTimes()).toEqual([0.05, 0.55, 1.05, 1.55])
    expect(strokes()).toEqual(lineAt(1))
  })

  it('carries on past the barline into the loop again', async () => {
    await engine.startPlayback(darbuka)
    audio.advance(2.9)
    expect(strokes()).toEqual(lineAt(0, 1, 2))
  })

  it('leaves the response silent, clicks and all, and calls again on the next downbeat', async () => {
    device = { ...DEVICE, callAndResponse: true }
    await engine.startPlayback(darbuka)
    audio.advance(2.9)
    expect(strokes()).toEqual(lineAt(0, 2))
    expect(clickTimes()).toEqual([0.05, 0.55, 2.05, 2.55])
  })

  it('plays through the Line alone: its mute leaves the click, and the click’s leaves it', async () => {
    device = { ...DEVICE, exerciseMuted: true }
    await engine.startPlayback(darbuka)
    audio.advance(0.9)
    expect(heard()).toEqual([['click', 0.05], ['click', 0.55]])

    device = { ...DEVICE, clickMuted: true }
    audio.advance(1)
    // Unmuting brings back what is still ringing too, so only the second bar's are looked at.
    expect(strokes().filter(([, when]) => Number(when) > 1)).toEqual(lineAt(1))
    expect(clickTimes().filter((when) => when > 1)).toEqual([])
  })

  it('follows the Line’s volume, and neither the groove’s nor the lead hand', async () => {
    const play = async (exercise = darbukaLine) => {
      await engine.startPlayback(() => ({ kind: 'exercise', exercise, device }))
      audio.advance(0.9)
      const played = levels()
      engine.stopPlayback()
      audio.clear()
      return played
    }
    const usual = await play()
    expect(Object.keys(usual)).toEqual(DARBUKA_FILES)
    device = { ...DEVICE, grooveMuted: true, grooveVolume: 0.2 }
    expect(await play()).toEqual(usual)
    expect(await play({ ...darbukaLine, leadHand: 'L' })).toEqual(usual)
    device = { ...DEVICE, exerciseVolume: 0.5 }
    const quieter = await play()
    for (const file of DARBUKA_FILES) expect(quieter[file]).toBeCloseTo(usual[file] / 2)
  })
})

describe('the recordings', () => {
  it('are loaded apart: the darbuka asks only for its own three, once', async () => {
    await engine.startPlayback(darbuka)
    await engine.startPlayback(darbuka)
    expect([...audio.requests].sort()).toEqual([...DARBUKA_FILES].sort())
  })

  it('leave the kit and the metronome nothing of the darbuka’s to wait for', async () => {
    await engine.startPlayback(kit)
    await engine.startPlayback(metronome)
    await engine.previewMetronomeSound(DEFAULT_METRONOME_SETTINGS)
    expect(audio.requests.length).toBeGreaterThan(0)
    expect(audio.requests.filter((file) => file.startsWith('darbuka'))).toEqual([])
  })

  it('play the darbuka with the kit’s missing', async () => {
    audio.missing.add('samples/oh_snare_center_vl13.flac')
    await expect(engine.startPlayback(kit)).rejects.toThrow()
    await engine.startPlayback(darbuka)
    audio.advance(0.9)
    expect(strokes()).toEqual(lineAt(0))
  })

  it.each([
    ['missing', () => audio.missing],
    ['undecodable', () => audio.undecodable],
  ])('when one is %s start nothing in its place, leave the kit and metronome playing, and load on the next try', async (_, bad) => {
    bad().add('darbuka/ka.wav')
    await expect(engine.startPlayback(darbuka)).rejects.toThrow()
    audio.advance(0.5)
    expect(heard()).toEqual([])

    await engine.startPlayback(kit)
    audio.advance(1)
    expect(audio.recordings().some(({ sound }) => sound.startsWith('samples/oh_snare_center'))).toBe(true)
    engine.stopPlayback()
    audio.clear()
    await engine.startPlayback(metronome)
    audio.advance(1)
    expect(clickTimes().length).toBeGreaterThan(0)
    expect(audio.recordings()).toEqual([])

    bad().clear()
    await engine.startPlayback(darbuka)
    audio.advance(0.9)
    expect(audio.recordings().map(({ sound }) => sound)).toEqual(DARBUKA_FILES)
  })

  it('outlast a context the system stopped, and so does a mute', async () => {
    await engine.startPlayback(darbuka)
    device = { ...DEVICE, exerciseMuted: true }
    audio.advance(0.5)
    engine.stopPlayback()
    audio.contexts[0].state = 'interrupted'

    await engine.startPlayback(darbuka)
    audio.advance(0.5)
    expect(audio.contexts).toHaveLength(2)
    expect(audio.requests).toHaveLength(3)
    expect(audio.recordings()).toEqual([])
    device = DEVICE
    audio.advance(1)
    expect(new Set(audio.recordings().map(({ sound }) => sound))).toEqual(new Set(DARBUKA_FILES))
  })
})

describe('a start while the recordings load', () => {
  it('never plays once it was stopped', async () => {
    const release = audio.hold('darbuka/')
    const start = engine.startPlayback(darbuka)
    engine.stopPlayback()
    await release()
    await start
    audio.advance(0.5)
    expect(heard()).toEqual([])
  })

  it('plays once however often it was stopped and started again', async () => {
    const release = audio.hold('darbuka/')
    const starts = [engine.startPlayback(darbuka)]
    engine.stopPlayback()
    starts.push(engine.startPlayback(darbuka), engine.startPlayback(darbuka))
    await release()
    await Promise.all(starts)
    audio.advance(0.9)
    expect(strokes()).toEqual(lineAt(0))
    expect(audio.requests).toHaveLength(3)
  })

  it('that another replaced and that then fails says nothing, and leaves the newer one playing', async () => {
    const release = audio.hold('darbuka/')
    audio.missing.add('darbuka/dum.wav')
    const cancelled = engine.startPlayback(darbuka)
    await engine.startPlayback(metronome)
    await release()
    await expect(cancelled).resolves.toBeUndefined()
    audio.advance(1)
    expect(clickTimes().some((when) => when > 0.5)).toBe(true)
  })
})

describe('stopping and starting quickly', () => {
  it('cuts off what was about to sound and begins again, nothing doubled', async () => {
    for (let i = 0; i < 5; i++) {
      await engine.startPlayback(darbuka)
      engine.stopPlayback()
    }
    expect(heard()).toEqual([])
    await engine.startPlayback(darbuka)
    audio.advance(0.9)
    expect(strokes()).toEqual(lineAt(0))
  })
})

describe('a stroke preview', () => {
  it('plays the stroke once, as loud as the line', async () => {
    await engine.previewStroke('T', device)
    audio.advance(0.5)
    expect(strokes()).toEqual([['darbuka/tek.wav', 0.05]])
    const preview = levels()['darbuka/tek.wav']
    audio.clear()
    await engine.startPlayback(darbuka)
    audio.advance(0.9)
    expect(levels()['darbuka/tek.wav']).toBe(preview)
  })

  it('is silent with the Line muted', async () => {
    await engine.previewStroke('D', { ...DEVICE, exerciseMuted: true })
    expect(audio.recordings()).toEqual([])
  })

  it.each([
    ['the darbuka', darbuka],
    ['the kit', kit],
    ['the metronome', metronome],
  ])('plays nothing while %s plays', async (_, source) => {
    await engine.startPlayback(source)
    audio.clear()
    await engine.previewStroke('K', device)
    expect(audio.recordings()).toEqual([])
  })

  it('plays nothing over an exercise that started, or was starting, while it loaded', async () => {
    const release = audio.hold('darbuka/')
    const preview = engine.previewStroke('K', device)
    const start = engine.startPlayback(darbuka)
    const late = engine.previewStroke('K', device)
    await release()
    await Promise.all([preview, start, late])
    audio.advance(0.9)
    expect(strokes()).toEqual(lineAt(0))
  })

  it('plays only the last of several picked while the recordings load', async () => {
    const release = audio.hold('darbuka/')
    const previews = [engine.previewStroke('D', device), engine.previewStroke('T', device)]
    await release()
    await Promise.all(previews)
    expect(strokes().map(([sound]) => sound)).toEqual(['darbuka/tek.wav'])
  })

  it('is cut off by a start', async () => {
    await engine.previewStroke('D', device)
    await engine.startPlayback(metronome)
    await settled()
    expect(audio.recordings()).toEqual([])
  })
})
