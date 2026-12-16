import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Exercise } from '@/core'
import { exportFile, newDarbukaExercise, parseImport } from '@/core'
import { kitExercise, storedRow, storedRows } from './testStorage'

type App = typeof import('./store')['useAppStore']

/** Opens the app on what's stored. Importing the store afresh is a reload. */
async function reload(): Promise<App> {
  vi.resetModules()
  const { launchApp, useAppStore } = await import('./store')
  await launchApp()
  return useAppStore
}

const darbuka = (id: string, now = 1) => ({ ...newDarbukaExercise({ id, now, timeSignature: '4/4' }), name: id })

/** The app opened on a library with these exercises, the first of them open and saved. */
async function openWith(...exercises: Exercise[]) {
  const app = await reload()
  await app.getState().importExercises(exercises, [], 'skip')
  app.getState().openExercise(exercises[0].id)
  await app.getState().saveNow()
  return app
}

const open = (app: App) => app.getState().editor.exercise
const libraryIds = (app: App) => app.getState().library.map((e) => e.id).sort()

const actualPut = IDBObjectStore.prototype.put

/** Storing an exercise fails, until the mock is restored. The device settings are still stored. */
const failSaves = () =>
  vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, value, key) {
    if (this.name === 'exercises') throw new DOMException('No room left', 'QuotaExceededError')
    return key === undefined ? actualPut.call(this, value) : actualPut.call(this, value, key)
  })

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.doUnmock('./darbuka')
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('switching instruments', () => {
  it('keeps a pending kit edit, and reopens each instrument on its own last exercise after a reload', async () => {
    const app = await openWith(kitExercise('kit'))
    app.getState().setBpm(123, { dragging: true })

    expect(await app.getState().switchInstrument('darbuka')).toBe(true)
    expect(open(app).id).toBe('rhythm:maqsum')
    app.getState().openExercise('rhythm:malfuf')
    app.getState().duplicateOpenExercise()
    const copy = open(app).id
    expect(await app.getState().switchInstrument('drum-kit')).toBe(true)
    expect(open(app).id).toBe('kit')
    await app.getState().saveNow()

    const again = await reload()
    expect(open(again)).toMatchObject({ id: 'kit', instrument: 'drum-kit', practice: { bpm: 123 } })
    await again.getState().switchInstrument('darbuka')
    expect(open(again)).toMatchObject({ id: copy, name: 'Malfuf', instrument: 'darbuka', timeSignature: '2/4' })
    await again.getState().saveNow()
    expect((await storedRows()).map((row) => row.id).sort()).toEqual([copy, 'kit'].sort())
  })

  it('stays on Home and keeps one mode across instruments without changing the Practice display settings', async () => {
    const app = await openWith(kitExercise('kit'))
    const { setBrowsing, setDeviceSettings, switchInstrument } = app.getState()
    setDeviceSettings({ beatCount: false, standFlash: false })
    setBrowsing(true)
    setDeviceSettings({ theme: 'light' })
    await switchInstrument('darbuka')
    expect(app.getState()).toMatchObject({ browsing: true, device: { theme: 'light', beatCount: false, standFlash: false } })
    expect(open(app).id).toBe('rhythm:maqsum')

    setDeviceSettings({ theme: 'auto' })
    await switchInstrument('drum-kit')
    expect(app.getState()).toMatchObject({ browsing: true, device: { theme: 'auto', beatCount: false, standFlash: false } })
    expect(open(app).id).toBe('kit')
  })

  it('opens Maqsum in Rhythms the first time, even with darbuka exercises in the Library', async () => {
    const app = await openWith(kitExercise('kit'), darbuka('iqa'))
    await app.getState().switchInstrument('darbuka')
    expect(open(app).id).toBe('rhythm:maqsum')
    expect(app.getState().device.libraryTab).toBe('rhythms')
  })

  it('stays, with the edits, the undo history and the clipboard, when a save fails, and goes once it is saved', async () => {
    const app = await openWith(kitExercise('kit'))
    const { dispatch } = app.getState()
    dispatch({ type: 'addBar' })
    dispatch({ type: 'copyBars' })
    const put = failSaves()
    app.getState().setBpm(123)
    const before = app.getState().editor
    expect([before.history.undo.length, before.clipboard?.bars.length]).toEqual([1, 1])

    expect(await app.getState().switchInstrument('darbuka')).toBe(false)
    expect(app.getState().editor).toBe(before)
    expect(app.getState().failedSaves).toEqual(['kit'])
    expect(app.getState().switching).toBe(false)
    expect(app.getState().device).toMatchObject({ lastOpenedId: 'kit', lastOpenedIds: { 'drum-kit': 'kit', darbuka: null } })

    put.mockRestore()
    expect(await app.getState().switchInstrument('darbuka')).toBe(true)
    expect(app.getState().failedSaves).toEqual([])
    expect(app.getState().editor).toMatchObject({ history: { undo: [], redo: [] }, clipboard: null, selection: null })
    expect(await storedRow('kit')).toMatchObject({ practice: { bpm: 123 } })
  })

  it('waits for an edit made while it waits, and stays if that one fails', async () => {
    const app = await openWith(kitExercise('kit'))
    app.getState().setBpm(100)
    const switched = app.getState().switchInstrument('darbuka')
    app.getState().setBpm(110, { dragging: true })
    expect(open(app).practice.bpm).toBe(110)
    expect(await switched).toBe(true)
    expect(await storedRow('kit')).toMatchObject({ practice: { bpm: 110 } })

    await app.getState().switchInstrument('drum-kit')
    const back = app.getState().switchInstrument('darbuka')
    failSaves()
    app.getState().setBpm(90)
    expect(await back).toBe(false)
    expect(open(app)).toMatchObject({ id: 'kit', practice: { bpm: 90 } })
  })

  it('opens once however often it is pressed while it waits', async () => {
    const app = await openWith(kitExercise('kit'))
    app.getState().setBpm(100)
    const opened: string[] = []
    app.subscribe((s, before) => {
      if (s.editor.exercise.id !== before.editor.exercise.id) opened.push(s.editor.exercise.id)
    })
    const { switchInstrument } = app.getState()
    expect(await Promise.all([switchInstrument('darbuka'), switchInstrument('darbuka')])).toEqual([false, true])
    expect(opened).toEqual(['rhythm:maqsum'])
    expect(app.getState().switching).toBe(false)
  })

  it('goes with whatever was asked for last', async () => {
    const app = await openWith(kitExercise('A'), kitExercise('B'))
    app.getState().setBpm(100)
    const { switchInstrument, openExercise } = app.getState()
    const given = switchInstrument('darbuka')
    expect(await switchInstrument('drum-kit')).toBe(true)
    expect(await given).toBe(false)
    expect(open(app).id).toBe('A')

    const overtaken = switchInstrument('darbuka')
    openExercise('B')
    expect(await overtaken).toBe(false)
    expect(open(app).id).toBe('B')
    expect(app.getState().switching).toBe(false)
  })

  it('takes the same path when an exercise for the other instrument is opened', async () => {
    const app = await openWith(kitExercise('kit'), darbuka('iqa'))
    const put = failSaves()
    app.getState().setBpm(123)
    app.getState().openExercise('iqa')
    expect(app.getState().switching).toBe(true)
    await vi.waitFor(() => expect(app.getState().switching).toBe(false))
    expect(open(app).id).toBe('kit')

    put.mockRestore()
    app.getState().openExercise('iqa')
    await vi.waitFor(() => expect(open(app).id).toBe('iqa'))
    expect(await storedRow('kit')).toMatchObject({ practice: { bpm: 123 } })
  })

  it('can happen while an import runs: the import stores everything and leaves what is open open', async () => {
    const app = await openWith(kitExercise('kit'))
    const importing = app.getState().importExercises([darbuka('iqa'), { ...kitExercise('kit'), name: 'From the file' }], [], 'replace')
    const switched = app.getState().switchInstrument('darbuka')
    expect(await importing).toEqual({ 'drum-kit': 1, darbuka: 1 })
    expect(await switched).toBe(true)
    expect(open(app).instrument).toBe('darbuka')
    await app.getState().switchInstrument('drum-kit')
    expect(open(app)).toMatchObject({ id: 'kit', name: 'From the file' })
    expect(libraryIds(app)).toEqual(['iqa', 'kit'])
  })

  it('works as usual where nothing can be stored', async () => {
    vi.stubGlobal('indexedDB', undefined)
    const app = await reload()
    expect(app.getState().saving).toBe(false)
    app.getState().setBpm(123)
    const { id } = open(app)
    expect(await app.getState().switchInstrument('darbuka')).toBe(true)
    expect(open(app).id).toBe('rhythm:maqsum')
    expect(await app.getState().switchInstrument('drum-kit')).toBe(true)
    expect(open(app)).toMatchObject({ id, practice: { bpm: 123 } })
  })
})

describe('the exercise opened on an instrument', () => {
  it('is its most recently opened one when the last open was deleted, or else Maqsum or a new exercise', async () => {
    const app = await openWith(kitExercise('kit'), darbuka('old', 1), darbuka('newer', 2), darbuka('last', 3))
    app.getState().openExercise('last')
    await vi.waitFor(() => expect(open(app).id).toBe('last'))
    await app.getState().switchInstrument('drum-kit')
    app.getState().deleteExercises(['last'])
    expect(open(app).id).toBe('kit')
    await app.getState().saveNow()

    const again = await reload()
    await again.getState().switchInstrument('darbuka')
    expect(open(again).id).toBe('newer')
    again.getState().deleteExercises(['newer', 'old', 'kit'])
    expect(open(again).id).toBe('rhythm:maqsum')
    await again.getState().switchInstrument('drum-kit')
    expect(open(again)).toMatchObject({ instrument: 'drum-kit', name: 'Untitled' })
  })

  it('is one for the same instrument after the open one is deleted', async () => {
    const app = await openWith(darbuka('iqa', 1), kitExercise('kit', 9), darbuka('wahda', 2))
    await vi.waitFor(() => expect(open(app).id).toBe('iqa'))
    app.getState().deleteExercises(['iqa'])
    expect(open(app).id).toBe('wahda')
    app.getState().deleteExercises(['wahda'])
    expect(open(app).id).toBe('rhythm:maqsum')
    expect(libraryIds(app)).toEqual(['kit'])
  })

  it('at launch is the one open last of all, and if it is gone, another for its instrument', async () => {
    const app = await openWith(kitExercise('kit', 9), darbuka('iqa'))
    await app.getState().switchInstrument('darbuka')
    app.getState().openExercise('iqa')
    await app.getState().saveNow()
    expect(open(await reload()).id).toBe('iqa')

    const db = await (await import('idb')).openDB('syncopate', 3)
    await db.delete('exercises', 'iqa')
    db.close()
    expect(open(await reload()).id).toBe('rhythm:maqsum')
  })
})

describe('a darbuka exercise', () => {
  async function openCopy() {
    const app = await openWith(kitExercise('kit'))
    await app.getState().switchInstrument('darbuka')
    app.getState().duplicateOpenExercise()
    return app
  }

  it('takes none of the kit’s own edits, as a copy too', async () => {
    const app = await openCopy()
    const { exercise } = app.getState().editor
    const state = app.getState()
    state.dispatch({ type: 'toggleGridPosition', row: 'snare', bar: 0, beat: 0, position: 0 })
    state.dispatch({ type: 'rest', stepBack: false })
    state.dispatch({ type: 'setTimeSignature', timeSignature: '3/4' })
    state.dispatch({ type: 'setExerciseSettings', settings: { sticking: 'alternate' } })
    state.setSwing(60)
    state.setPattern('hihatEighths')
    state.setBassDrum('feathered')
    state.setHihatFoot('twoAndFour')
    state.createExercise()
    state.createFromPattern({ pattern: 'R L', grid: 'sixteenths', bars: 1 })
    expect(open(app)).toBe(exercise)
    expect(app.getState()).toMatchObject({ refusedEdits: 0, editor: { history: { undo: [] } } })

    state.dispatch({ type: 'moveTo', bar: 0, beat: 2 })
    expect(app.getState().editor.cursor).toEqual({ bar: 0, position: 8 })
  })

  it('takes none of the kit’s edits and a kit exercise none of the darbuka’s', async () => {
    const app = await openWith(kitExercise('kit'), darbuka('d'))
    const { dispatch, createDarbukaExercise } = app.getState()
    const { exercise, history } = app.getState().editor
    dispatch({ type: 'chooseStroke', choice: 'K' })
    dispatch({ type: 'tapStep', bar: 0, position: 0 })
    dispatch({ type: 'clearBar' })
    createDarbukaExercise('2/4')
    expect(app.getState().editor).toMatchObject({ exercise, history })
    expect('choice' in app.getState().editor).toBe(false)
  })

  it('counts each refused edit on a rhythm, for its notice', async () => {
    const app = await openWith(kitExercise('kit'))
    await app.getState().switchInstrument('darbuka')
    const { bars } = open(app)
    const edits = [
      { type: 'addBar' },
      { type: 'tapStep', bar: 0, position: 0 },
      { type: 'holdThrough', bar: 0, position: 0, through: 1 },
      { type: 'clearStep' },
      { type: 'clearBar' },
      { type: 'deleteBar' },
      { type: 'undo' },
    ] as const
    for (const edit of edits) app.getState().dispatch(edit)
    expect(app.getState().refusedEdits).toBe(edits.length)
    expect(open(app).bars).toBe(bars)
    app.getState().setEditing(true)
    expect(app.getState().editing).toBe(false)
  })

  it('keeps its lead, tempo, loop and clean runs, and a rhythm forgets all but its clean runs', async () => {
    const app = await openWith(kitExercise('kit'))
    await app.getState().switchInstrument('darbuka')
    const strokes = open(app).bars
    const practice = () => {
      app.getState().setLeadHand('L')
      app.getState().setBpm(66)
      app.getState().setLoop(0, 0)
    }
    practice()
    app.getState().logCleanRun()
    app.getState().duplicateOpenExercise()
    const copy = open(app).id
    expect(open(app)).toMatchObject({ leadHand: 'L', practice: { bpm: 66, loopRange: { first: 0, last: 0 } }, bars: strokes })
    expect('cleanRuns' in open(app)).toBe(false)
    app.getState().setBpm(70)
    app.getState().logCleanRun()
    await app.getState().saveNow()

    const again = await reload()
    expect(open(again)).toMatchObject({ id: copy, leadHand: 'L', practice: { bpm: 70 }, cleanRuns: [{ bpm: 70 }] })
    again.getState().openExercise('rhythm:maqsum')
    expect(open(again)).toMatchObject({ leadHand: 'R', practice: { loopRange: null } })
    expect(open(again).practice.bpm).not.toBe(66)
    expect(again.getState().builtInCleanRuns['rhythm:maqsum']).toMatchObject([{ bpm: 66 }])
  })
})

describe('with the darbuka switched off', () => {
  /** Reloads as the build to go back to, or as this one again. */
  async function reloadWith(enabled: boolean) {
    vi.doMock('./darbuka', () => ({ DARBUKA_ENABLED: enabled }))
    return reload()
  }

  it('launches on the kit, keeps every darbuka exercise, and has the last one open when it is back', async () => {
    const app = await openWith(kitExercise('kit'), darbuka('iqa'))
    app.getState().openExercise('iqa')
    await vi.waitFor(() => expect(open(app).id).toBe('iqa'))
    await app.getState().saveNow()

    const off = await reloadWith(false)
    expect(open(off).id).toBe('kit')
    expect(await off.getState().switchInstrument('darbuka')).toBe(false)
    off.getState().openExercise('iqa')
    off.getState().openExercise('rhythm:maqsum')
    await off.getState().saveNow()
    expect(open(off).id).toBe('kit')
    const { library, folders } = off.getState()
    expect(parseImport(JSON.stringify(exportFile(library, folders)))).toMatchObject({ ok: true, exercises: [{ id: 'iqa' }, { id: 'kit' }] })

    const on = await reloadWith(true)
    expect(open(on).id).toBe('kit')
    await on.getState().switchInstrument('darbuka')
    expect(open(on).id).toBe('iqa')
  })

  it('still imports darbuka exercises, and opens a new exercise with only those stored', async () => {
    const off = await reloadWith(false)
    expect(await off.getState().importExercises([darbuka('iqa')], [], 'skip')).toEqual({ 'drum-kit': 0, darbuka: 1 })
    await off.getState().saveNow()
    const again = await reloadWith(false)
    expect(open(again)).toMatchObject({ instrument: 'drum-kit', name: 'Untitled' })
    expect(libraryIds(again)).toContain('iqa')
  })
})
