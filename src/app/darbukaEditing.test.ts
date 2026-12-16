import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DarbukaCommand, DarbukaExercise, Exercise } from '@/core'
import { DEFAULT_DEVICE_SETTINGS, darbukaParts, exampleExercises, isKitExercise, newDarbukaExercise, schedule } from '@/core'
import { kitExercise, storedRows } from './testStorage'

type App = typeof import('./store')['useAppStore']

/** Opens the app on what's stored. Importing the store afresh is a reload. */
async function reload(): Promise<App> {
  vi.resetModules()
  const { launchApp, useAppStore } = await import('./store')
  await launchApp()
  return useAppStore
}

/** The app opened on a library with these exercises, the first of them open and saved. */
async function openWith(...exercises: Exercise[]) {
  const app = await reload()
  await app.getState().importExercises(exercises, [], 'skip')
  app.getState().openExercise(exercises[0].id)
  await app.getState().saveNow()
  return app
}

const darbuka = (id: string, timeSignature: '4/4' | '2/4' = '4/4') => ({ ...newDarbukaExercise({ id, now: 1, timeSignature }), name: id })

function open(app: App): DarbukaExercise {
  const { exercise } = app.getState().editor
  if (isKitExercise(exercise)) throw new Error('A kit exercise is open')
  return exercise
}
const dispatch = (app: App, ...commands: DarbukaCommand[]) => commands.forEach((command) => app.getState().dispatch(command))
const attacks = (app: App) => open(app).bars.map((bar) => bar.attacks.map((a) => `${a.position} ${a.stroke} ${a.length}`))

/** Each attack of a one-bar 4/4 exercise as the staff prints it and as it's scheduled: its tick and its stroke. */
const printed = (app: App) => darbukaParts(open(app))[0].hands.flatMap((e) => (e.kind === 'chord' && !e.notes[0].tied ? [`${e.start} ${e.notes[0].stroke}`] : []))
const SOUND: Record<string, string> = { dum: 'D', tek: 'T', ka: 'K' }
const scheduled = (app: App) => {
  const { practice } = open(app)
  const pass = (4 * 60) / practice.bpm
  const { events } = schedule(open(app), practice, { ...DEFAULT_DEVICE_SETTINGS, countIn: false }, 'start', pass - 0.001)
  return events.filter((e) => e.kind === 'exercise').map((e) => `${e.position.tick} ${SOUND[e.instrument]}`)
}

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('editing a darbuka exercise', () => {
  it('puts a Ka inside a held Dum, undoes and redoes it, and is the same on the staff, played and after a reload', async () => {
    const app = await openWith(darbuka('mine'))
    dispatch(
      app,
      { type: 'chooseStroke', choice: 'D' },
      { type: 'tapStep', bar: 0, position: 0 },
      { type: 'holdThrough', bar: 0, position: 0, through: 3 },
      { type: 'chooseStroke', choice: 'K' },
      { type: 'tapStep', bar: 0, position: 2 },
    )
    const split = [['0 D 2', '2 K 2']]
    expect(attacks(app)).toEqual(split)
    dispatch(app, { type: 'undo' })
    expect(attacks(app)).toEqual([['0 D 4']])
    dispatch(app, { type: 'redo' })
    expect(attacks(app)).toEqual(split)
    expect(printed(app)).toEqual(['0 D', '6 K'])
    expect(scheduled(app)).toEqual(printed(app))

    await app.getState().saveNow()
    const again = await reload()
    expect(attacks(again)).toEqual(split)
    expect(printed(again)).toEqual(['0 D', '6 K'])
    expect(scheduled(again)).toEqual(printed(again))
  })

  it('keeps several bars and their loop through a reload', async () => {
    const app = await openWith(darbuka('mine', '2/4'))
    dispatch(app, { type: 'tapStep', bar: 0, position: 0 }, { type: 'duplicateBar' }, { type: 'addBar' })
    app.getState().loopCursorBars()
    await app.getState().saveNow()
    const again = await reload()
    expect(attacks(again)).toEqual([['0 D 1'], ['0 D 1'], []])
    expect(open(again).practice.loopRange).toEqual({ first: 2, last: 2 })
  })

  it('takes a change of lead hand back', async () => {
    const app = await openWith(darbuka('mine'))
    app.getState().setLeadHand('L')
    expect(open(app).leadHand).toBe('L')
    dispatch(app, { type: 'undo' })
    expect(open(app).leadHand).toBe('R')
  })

  it('keeps the undo history as the tempo, the loop and the name change', async () => {
    const app = await openWith(darbuka('mine'))
    dispatch(app, { type: 'tapStep', bar: 0, position: 0 })
    app.getState().setBpm(70)
    app.getState().setLoop(0, 0)
    app.getState().renameExercise('mine', 'Ours')
    dispatch(app, { type: 'undo' })
    expect(open(app)).toMatchObject({ name: 'Ours', bars: [{ attacks: [] }], practice: { bpm: 70, loopRange: { first: 0, last: 0 } } })
  })
})

describe('what opens in editing', () => {
  it.each(['4/4', '2/4'] as const)('is a new exercise in %s, with one silent bar, filed beside the open one', async (timeSignature) => {
    const app = await openWith(darbuka('mine'))
    const folderId = app.getState().createFolder()
    app.getState().moveToFolder(['mine'], folderId)
    app.getState().setFolderCollapsed(folderId, true)
    app.getState().setBrowsing(true)
    app.getState().createDarbukaExercise(timeSignature)
    expect(open(app)).toMatchObject({ timeSignature, folderId, bars: [{ attacks: [] }], instrument: 'darbuka' })
    expect(app.getState()).toMatchObject({ editing: true, browsing: false, device: { screen: 'practice', collapsedFolderIds: [] } })

    // Left as it was, it goes, as the kit's does.
    const { id } = open(app)
    app.getState().openExercise('mine')
    expect(app.getState().library.some((e) => e.id === id)).toBe(false)
    await app.getState().saveNow()
    expect((await storedRows()).map((row) => row.id)).toEqual(['mine'])
  })

  it('is a copy of a rhythm, but not a copy of one’s own', async () => {
    const app = await openWith(darbuka('mine'))
    app.getState().duplicateOpenExercise()
    expect(app.getState().editing).toBe(false)
    app.getState().openExercise('rhythm:maqsum')
    app.getState().duplicateOpenExercise()
    expect(open(app).name).toBe('Maqsum')
    expect(app.getState()).toMatchObject({ editing: true, browsing: false })
  })

  it('is not the kit’s new exercise, nor its copy of a built-in one', async () => {
    const app = await openWith(kitExercise('kit'))
    app.getState().createExercise()
    expect(app.getState().editing).toBe(false)
    app.getState().openExercise(exampleExercises()[0].id)
    app.getState().duplicateOpenExercise()
    expect(app.getState().editing).toBe(false)
  })
})

describe('switching instrument while editing', () => {
  it('goes on editing, if asked to and the other exercise can be edited, with an empty clipboard and history', async () => {
    const app = await openWith(darbuka('mine'), kitExercise('kit'))
    app.getState().setEditing(true)
    dispatch(app, { type: 'tapStep', bar: 0, position: 0 }, { type: 'copyBars' })
    const fresh = { clipboard: null, history: { undo: [], redo: [] }, selection: null }

    await app.getState().switchInstrument('drum-kit', { keepEditing: true })
    expect(app.getState()).toMatchObject({ editing: true, editor: { exercise: { id: 'kit' }, ...fresh } })
    app.getState().dispatch({ type: 'addBar' })
    app.getState().dispatch({ type: 'copyBars' })
    await app.getState().switchInstrument('darbuka', { keepEditing: true })
    expect(app.getState()).toMatchObject({ editing: true, editor: { exercise: { id: 'mine' }, ...fresh } })
    dispatch(app, { type: 'pasteBars' }, { type: 'undo' })
    expect(attacks(app)).toEqual([['0 D 1']])

    await app.getState().switchInstrument('drum-kit')
    expect(app.getState().editing).toBe(false)
  })

  it('practices a rhythm, then resumes editing on returning to the kit', async () => {
    const app = await openWith(kitExercise('kit'), darbuka('mine'))
    app.getState().setEditing(true)
    await app.getState().switchInstrument('darbuka', { keepEditing: true })
    expect(open(app).id).toBe('rhythm:maqsum')
    expect(app.getState().editing).toBe(false)
    await app.getState().switchInstrument('drum-kit', { keepEditing: true })
    expect(app.getState().editing).toBe(true)
  })

  it('stays in editing, with the clipboard and the history, when a save fails', async () => {
    const app = await openWith(darbuka('mine'), kitExercise('kit'))
    app.getState().setEditing(true)
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw new DOMException('No room left', 'QuotaExceededError')
    })
    dispatch(app, { type: 'tapStep', bar: 0, position: 0 }, { type: 'copyBars' })
    const before = app.getState().editor
    expect(await app.getState().switchInstrument('drum-kit', { keepEditing: true })).toBe(false)
    expect(app.getState().editor).toBe(before)
    expect(before.clipboard?.bars).toHaveLength(1)
    expect(before.history.undo).toHaveLength(1)
    expect(app.getState().editing).toBe(true)
  })
})
