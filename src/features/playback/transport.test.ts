import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Exercise } from '@/core'
import { DEFAULT_DEVICE_SETTINGS, newEditorState, rudimentExercises } from '@/core'
import type { FakeAudio } from './fakeAudio'
import { DARBUKA_FILES, darbukaLine, fakeAudio, settled } from './fakeAudio'

const KIT_LINE = rudimentExercises()[0]

let audio: FakeAudio
let transport: typeof import('./transport')
let store: typeof import('@/app/store').useAppStore

beforeEach(async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {}) // a failed load is logged
  audio = fakeAudio()
  vi.resetModules()
  transport = await import('./transport')
  store = (await import('@/app/store')).useAppStore
  store.setState({ device: { ...DEFAULT_DEVICE_SETTINGS, countIn: false } })
  open(darbukaLine)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

/** Opens an exercise as it is. */
function open(exercise: Exercise) {
  store.setState({ editor: newEditorState(exercise) })
}

const playing = () => {
  const { playing, metronomePlaying } = store.getState()
  return { playing, metronomePlaying }
}
const files = () => audio.recordings().map(({ sound }) => sound)

describe('a darbuka exercise', () => {
  it('plays, pauses, resumes where it left off and stops, as the kit’s does', async () => {
    transport.togglePause()
    await settled()
    audio.advance(0.35) // the Dum and the Tek have been heard
    transport.togglePause()
    expect(playing().playing).toBe(false)
    expect(files()).toEqual(['darbuka/dum.wav', 'darbuka/tek.wav'])

    transport.togglePause()
    await settled()
    audio.advance(0.2)
    expect(files()).toEqual(DARBUKA_FILES)
    transport.togglePlayback()
    expect(playing().playing).toBe(false)
  })

  it('stops when an exercise for the other instrument opens, playing or still loading', async () => {
    const release = audio.hold('darbuka/')
    transport.togglePlayback()
    open(KIT_LINE)
    expect(playing().playing).toBe(false)
    await release()
    audio.advance(0.5)
    expect(audio.heard()).toEqual([])

    transport.togglePlayback()
    await settled()
    audio.advance(0.5)
    expect(files().length).toBeGreaterThan(0)
    audio.clear()
    open(darbukaLine)
    audio.advance(0.5)
    expect(playing().playing).toBe(false)
    expect(audio.heard()).toEqual([])
  })
})

describe('editing a darbuka exercise', () => {
  it('loops the bar being edited, as it is now, with no response turn', async () => {
    open({ ...darbukaLine, bars: [darbukaLine.bars[0], { attacks: [] }] })
    const { setDeviceSettings, dispatch, setEditing } = store.getState()
    setDeviceSettings({ callAndResponse: true })
    setEditing(true)
    dispatch({ type: 'moveTo', bar: 1, beat: 0 })
    dispatch({ type: 'chooseStroke', choice: 'K' })
    dispatch({ type: 'tapStep', bar: 1, position: 4 })
    transport.togglePlayback()
    await settled()
    // Three passes of a second each: the first bar is never heard, and no pass is left to the player.
    for (let i = 0; i < 29; i++) audio.advance(0.1)
    expect(files()).toEqual(['darbuka/ka.wav', 'darbuka/ka.wav', 'darbuka/ka.wav'])
  })
})

describe('editing a drum kit exercise', () => {
  it('repeats the bar being edited, then the saved loop again once editing ends', async () => {
    const { playhead } = await import('./engine')
    const loopRange = { first: 0, last: 1 }
    const bars = [0, 1, 2].map(() => KIT_LINE.bars[0])
    open({ ...KIT_LINE, id: 'kit', bars, practice: { ...KIT_LINE.practice, loopRange } })
    const { dispatch, setEditing } = store.getState()
    const barsHeard = () => {
      const heard = new Set<number | undefined>()
      for (let i = 0; i < 120; i++) {
        audio.advance(0.1)
        heard.add(playhead()?.position.bar)
      }
      return [...heard].filter((bar) => bar !== undefined).sort()
    }
    const saved = () => store.getState().editor.exercise.practice.loopRange
    setEditing(true)
    dispatch({ type: 'moveTo', bar: 2, beat: 0 })
    transport.togglePlayback()
    await settled()
    expect(barsHeard()).toEqual([2])
    expect(saved()).toEqual(loopRange)

    transport.togglePlayback()
    setEditing(false)
    expect(saved()).toEqual(loopRange)
    transport.togglePlayback()
    await settled()
    expect(barsHeard()).toEqual([0, 1])
  })
})

describe('a change of instrument', () => {
  it('stops the exercise as it is asked for, before the saves are done, and leaves the metronome playing', async () => {
    transport.togglePlayback()
    await settled()
    const switched = store.getState().switchInstrument('drum-kit')
    expect(store.getState().switching).toBe(true)
    expect(playing().playing).toBe(false)
    expect(await switched).toBe(true)

    transport.toggleMetronome()
    await settled()
    await store.getState().switchInstrument('darbuka')
    expect(playing()).toEqual({ playing: false, metronomePlaying: true })
    transport.toggleMetronome()
  })
})

describe('a cancelled start that fails late', () => {
  // Each start waits for its own files, so the first one's fail once the second is under way.
  const starts = {
    darbuka: { path: 'darbuka/', file: 'darbuka/ka.wav', start: () => (open(darbukaLine), transport.togglePlayback()) },
    kit: { path: 'samples/', file: 'samples/oh_hh_closed_vl2_rr1.flac', start: () => (open(KIT_LINE), transport.togglePlayback()) },
    metronome: { path: 'samples/', file: 'samples/oh_hh_closed_vl2_rr1.flac', start: () => transport.toggleMetronome() },
  }

  it.each([
    ['darbuka', 'metronome'],
    ['darbuka', 'kit'],
    ['kit', 'darbuka'],
    ['metronome', 'darbuka'],
  ] as const)('(the %s’s) leaves the %s playing, and shown as playing', async (first, second) => {
    audio.missing.add(starts[first].file)
    const release = audio.hold(starts[first].path)
    starts[first].start()
    starts[second].start()
    await settled()
    const shown = { playing: second !== 'metronome', metronomePlaying: second === 'metronome' }
    expect(playing()).toEqual(shown)
    await release()
    expect(playing()).toEqual(shown)
    audio.clear()
    audio.advance(1)
    expect(audio.heard().length).toBeGreaterThan(0)
  })

  it.each(['togglePlayback', 'toggleMetronome'] as const)('leaves %s playing when it was started again itself', async (toggle) => {
    open(KIT_LINE)
    // The second start closes the context the first is waiting for, and the browser says so late.
    const waiting = audio.stallNextContext()
    transport[toggle]()
    transport[toggle]()
    transport[toggle]()
    await settled()
    const shown = playing()
    expect(Object.values(shown)).toContain(true)
    waiting.fail()
    await settled()
    expect(playing()).toEqual(shown)
  })
})

describe('the darbuka’s recordings failing to load', () => {
  const state = () => store.getState().darbukaSounds

  it.each([
    ['missing', () => audio.missing],
    ['undecodable', () => audio.undecodable],
  ])('is said when one is %s, and Try again makes it good', async (_, bad) => {
    bad().add('darbuka/tek.wav')
    expect(state()).toBe('ok')
    transport.togglePlayback()
    await settled()
    expect(state()).toBe('failed')
    expect(playing().playing).toBe(false)

    const retry = transport.loadDarbukaSounds()
    expect(state()).toBe('retrying')
    await retry
    expect(state()).toBe('failed')

    bad().clear()
    await transport.loadDarbukaSounds()
    expect(state()).toBe('ok')
    expect(playing().playing).toBe(false)
    transport.togglePlayback()
    await settled()
    audio.advance(0.5)
    expect(files()).toEqual(DARBUKA_FILES)
  })

  it('is said once a stroke is picked, and Play tries again too', async () => {
    audio.missing.add('darbuka/tek.wav')
    transport.hearStroke('D')
    await settled()
    expect(state()).toBe('failed')
    audio.missing.clear()
    transport.togglePlayback()
    expect(state()).toBe('retrying')
    transport.togglePlayback() // stopped again, but what it says is about the recordings
    await settled()
    expect(state()).toBe('ok')
  })

  it('is never said of the kit’s', async () => {
    audio.missing.add('samples/oh_hh_closed_vl2_rr1.flac')
    open(KIT_LINE)
    transport.togglePlayback()
    await settled()
    expect(playing().playing).toBe(false)
    expect(state()).toBe('ok')
  })
})

describe('hearing a stroke', () => {
  it('comes with choosing it in the bar editor, and Hold is silent', async () => {
    const { chooseStroke } = await import('@/features/editor/chooseStroke')
    chooseStroke('T')
    await settled()
    expect(store.getState().editor).toMatchObject({ choice: 'T' })
    chooseStroke('hold')
    await settled()
    expect(store.getState().editor).toMatchObject({ choice: 'hold' })
    expect(files()).toEqual(['darbuka/tek.wav'])
  })

  it('plays it with the mix as it is, unless something is playing', async () => {
    transport.hearStroke('K')
    await settled()
    expect(files()).toEqual(['darbuka/ka.wav'])
    transport.toggleMetronome()
    await settled()
    audio.clear()
    transport.hearStroke('K')
    await settled()
    expect(files()).toEqual([])
  })
})
