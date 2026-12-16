import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Exercise } from '@/core'
import { SCHEMA_VERSION, exampleExercises, newExercise } from '@/core'
import type { StoredRow } from './testStorage'
import { kitExercise, newerRow, storedRow, storedRows, v12Row, writeRows } from './testStorage'

type Store = typeof import('./store')

/** Opens the app on what's stored. Importing the store afresh is a reload. */
async function reload(): Promise<Store['useAppStore']> {
  vi.resetModules()
  const { launchApp, useAppStore } = await import('./store')
  await launchApp()
  return useAppStore
}

/** The app opened on a library with these exercises, the first of them open. */
async function openWith(...names: string[]) {
  const app = await reload()
  await app.getState().importExercises(names.map((name, i) => ({ ...newExercise({ id: name, now: i }), name })), [], 'skip')
  app.getState().openExercise(names[0])
  await savesDone()
  return app
}

describe('desktop editing', () => {
  it('opens another exercise at bar one with no selection', async () => {
    const app = await openWith('A', 'B')
    app.getState().setEditing(true)
    app.getState().dispatch({ type: 'addBar' })
    app.getState().dispatch({ type: 'pickNote', row: 'snare', bar: 1, beat: 0, position: 0 })
    expect(app.getState().editor).toMatchObject({ noteSelection: { bar: 1 } })
    app.getState().openExercise('B')
    expect(app.getState()).toMatchObject({
      editing: true,
      editor: { exercise: { id: 'B' }, cursor: { bar: 0 }, selection: null, noteSelection: null },
    })
  })

  it('keeps editing a duplicate and the exercise left after deleting it', async () => {
    const app = await openWith('A')
    app.getState().setEditing(true)
    app.getState().duplicateOpenExercise()
    const copy = app.getState().editor.exercise.id
    expect(copy).not.toBe('A')
    expect(app.getState().editing).toBe(true)
    app.getState().deleteExercises([copy])
    expect(app.getState()).toMatchObject({ editing: true, editor: { exercise: { id: 'A' } } })
  })

  it('hides the editor on a built-in and resumes on an editable exercise or copy', async () => {
    const app = await openWith('A')
    app.getState().setEditing(true)
    app.getState().openExercise(exampleExercises()[0].id)
    expect(app.getState().editing).toBe(false)
    app.getState().openExercise('A')
    expect(app.getState().editing).toBe(true)
    app.getState().openExercise(exampleExercises()[0].id)
    app.getState().duplicateOpenExercise()
    expect(app.getState().editing).toBe(true)
  })

  it('can leave editing while a built-in hides the editor', async () => {
    const app = await openWith('A')
    app.getState().setEditing(true)
    app.getState().openExercise(exampleExercises()[0].id)
    app.getState().setEditing(false)
    app.getState().openExercise('A')
    expect(app.getState().editing).toBe(false)
  })

  it('leaves editing for the Metronome, even while the editor is hidden', async () => {
    const app = await openWith('A')
    app.getState().setEditing(true)
    app.getState().openExercise(exampleExercises()[0].id)
    app.getState().setDeviceSettings({ screen: 'metronome' })
    app.getState().openExercise('A')
    app.getState().setDeviceSettings({ screen: 'practice' })
    expect(app.getState().editing).toBe(false)
  })

  it('opens an exercise for practice from Home', async () => {
    const app = await openWith('A', 'B')
    app.getState().setEditing(true)
    app.getState().setBrowsing(true)
    app.getState().openExercise('B')
    expect(app.getState()).toMatchObject({ editing: false, editor: { exercise: { id: 'B' } } })
  })

  it('keeps editing a new exercise until Done editing or Esc', async () => {
    const app = await openWith('A')
    app.getState().setEditing(true)
    app.getState().createExercise()
    expect(app.getState().editor.exercise.id).not.toBe('A')
    expect(app.getState().editing).toBe(true)
    app.getState().setEditing(false)
    app.getState().openExercise('A')
    expect(app.getState().editing).toBe(false)
  })

  it('starts practicing after a reload, even if editing was on', async () => {
    const app = await openWith('A', 'B')
    app.getState().setEditing(true)
    const restarted = await reload()
    expect(restarted.getState().editing).toBe(false)
    restarted.getState().openExercise('B')
    expect(restarted.getState().editing).toBe(false)
  })
})

const actualPut = IDBObjectStore.prototype.put

/** While `failing` says so, storing an exercise fails. Everything else is stored. */
function failSaves(failing: (exercise: Exercise) => boolean = () => true) {
  return vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, value, key) {
    if (this.name === 'exercises' && failing(value as Exercise)) throw new DOMException('No room left', 'QuotaExceededError')
    return key === undefined ? actualPut.call(this, value) : actualPut.call(this, value, key)
  })
}

/** Storing an exercise goes through, but its transaction comes to nothing: how a full disk fails, later than the put. */
function abortNextSave() {
  vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(function (this: IDBObjectStore, value) {
    const request = actualPut.call(this, value)
    request.addEventListener('success', () => this.transaction.abort())
    return request
  })
}

/** Lets the saves under way finish, without starting any. */
const savesDone = () => new Promise((resolve) => setTimeout(resolve, 50))

const inLibrary = (app: Store['useAppStore'], id: string) => app.getState().library.find((e) => e.id === id)

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Home', () => {
  it('leaves Home for the chosen screen, even when it was already the device setting', async () => {
    const app = await openWith('A')
    app.getState().setBrowsing(true)
    app.getState().setDeviceSettings({ libraryTab: 'rudiments' })
    expect(app.getState().browsing).toBe(true)
    app.getState().setDeviceSettings({ screen: 'practice' })
    expect(app.getState()).toMatchObject({ browsing: false, device: { screen: 'practice' } })
  })

  it('duplicates the selection in list order and keeps the open exercise', async () => {
    const app = await openWith('A', 'B', 'C')
    const book = app.getState().createFolder()
    app.getState().moveToFolder(['B'], book)
    app.getState().duplicateExercises(['C', 'B', 'gone'])
    const { editor, library } = app.getState()
    expect(editor.exercise.id).toBe('A')
    expect(library.map((e) => e.name)).toEqual(['B (copy)', 'C (copy)', 'A', 'B', 'C'])
    expect(library[0].folderId).toBe(book)
    expect(new Set(library.map((e) => e.id)).size).toBe(5)
    await app.getState().saveNow()
    const reopened = await reload()
    expect(inLibrary(reopened, library[0].id)).toMatchObject({ name: 'B (copy)', folderId: book })
    expect(inLibrary(reopened, library[1].id)?.name).toBe('C (copy)')
  })

  it('can retry saving every copy after a failed batch', async () => {
    const app = await openWith('A', 'B')
    const put = failSaves()
    app.getState().duplicateExercises(['A', 'B'])
    const ids = app.getState().library.slice(0, 2).map((e) => e.id)
    expect(await app.getState().saveNow()).toBe(false)
    expect(app.getState().failedSaves).toEqual(ids)
    put.mockRestore()
    expect(await app.getState().saveNow()).toBe(true)
    expect(app.getState().failedSaves).toEqual([])
  })

  it('opens New on Practice from Home even after the Metronome', async () => {
    const app = await openWith('A')
    app.getState().setDeviceSettings({ screen: 'metronome' })
    app.getState().setBrowsing(true)
    app.getState().createExercise()
    expect(app.getState()).toMatchObject({ browsing: false, editing: false, device: { screen: 'practice' } })
    expect(app.getState().editor.exercise.id).not.toBe('A')
  })
})

describe('saving an edit', () => {
  it('keeps an exercise whose save failed, and saves it on a retry', async () => {
    const app = await openWith('A')
    const put = failSaves()
    app.getState().setBpm(123)
    await savesDone()
    expect(app.getState().failedSaves).toEqual(['A'])
    put.mockRestore()
    expect(await app.getState().saveNow()).toBe(true)
    expect(app.getState().failedSaves).toEqual([])
    expect(inLibrary(await reload(), 'A')?.practice.bpm).toBe(123)
  })

  it('counts a save as failed when its transaction aborts after the put', async () => {
    const app = await openWith('A')
    abortNextSave()
    app.getState().setBpm(123)
    await savesDone()
    expect(app.getState().failedSaves).toEqual(['A'])
    expect(await app.getState().saveNow()).toBe(true)
    expect(inLibrary(await reload(), 'A')?.practice.bpm).toBe(123)
  })

  it('still has the exercise to save after a retry that fails too', async () => {
    const app = await openWith('A')
    const put = failSaves()
    app.getState().setBpm(123)
    expect(await app.getState().saveNow()).toBe(false)
    expect(await app.getState().saveNow()).toBe(false)
    expect(app.getState().failedSaves).toEqual(['A'])
    put.mockRestore()
    expect(await app.getState().saveNow()).toBe(true)
    expect(inLibrary(await reload(), 'A')?.practice.bpm).toBe(123)
  })

  it('replaces the version waiting with a later edit, whose own save clears it', async () => {
    const app = await openWith('A')
    const put = failSaves()
    app.getState().setBpm(100)
    await savesDone()
    app.getState().setBpm(110)
    await savesDone()
    expect(app.getState().failedSaves).toEqual(['A'])
    put.mockRestore()
    app.getState().setNormalBpm(90)
    await savesDone()
    expect(app.getState().failedSaves).toEqual([])
    const { practice } = inLibrary(await reload(), 'A')!
    expect([practice.bpm, practice.normalBpm]).toEqual([110, 90])
  })

  it('ignores an older save failing once a newer version is on its way', async () => {
    const app = await openWith('A')
    abortNextSave()
    app.getState().setBpm(100)
    app.getState().setBpm(110)
    const seen: string[][] = []
    app.subscribe(({ failedSaves }) => seen.push(failedSaves))
    expect(await app.getState().saveNow()).toBe(true)
    expect(seen.flat()).toEqual([])
    expect(inLibrary(await reload(), 'A')?.practice.bpm).toBe(110)
  })

  it("doesn't take an older save's success for the newer version's", async () => {
    const app = await openWith('A')
    const put = failSaves(({ practice }) => practice.bpm === 110)
    app.getState().setBpm(100)
    app.getState().setBpm(110)
    await savesDone()
    expect(app.getState().failedSaves).toEqual(['A'])
    put.mockRestore()
    expect(await app.getState().saveNow()).toBe(true)
    expect(inLibrary(await reload(), 'A')?.practice.bpm).toBe(110)
  })
})

describe('with a save failed', () => {
  it('opens another exercise, and keeps the edits and the failure for the session', async () => {
    const app = await openWith('A', 'B')
    const put = failSaves()
    app.getState().setBpm(123)
    await savesDone()
    app.getState().openExercise('B')
    await savesDone()
    expect(app.getState().editor.exercise.id).toBe('B')
    // Only the time B was opened is lost, which isn't an edit.
    expect(app.getState().failedSaves).toEqual(['A'])
    expect(inLibrary(app, 'A')?.practice.bpm).toBe(123)
    app.getState().openExercise('A')
    await savesDone()
    expect(app.getState().editor.exercise.practice.bpm).toBe(123)
    expect(app.getState().failedSaves).toEqual(['A'])
    app.getState().openExercise('B')
    put.mockRestore()
    // Saving the open exercise leaves the other one waiting.
    app.getState().setBpm(90)
    await savesDone()
    expect(app.getState().failedSaves).toEqual(['A'])
    expect(await app.getState().saveNow()).toBe(true)
    expect(inLibrary(await reload(), 'A')?.practice.bpm).toBe(123)
  })

  it('saves an exercise opened again once saving works', async () => {
    const app = await openWith('A', 'B')
    const put = failSaves()
    app.getState().setBpm(123)
    app.getState().openExercise('B')
    await savesDone()
    put.mockRestore()
    app.getState().openExercise('A')
    await savesDone()
    expect(app.getState().failedSaves).toEqual([])
    expect(inLibrary(await reload(), 'A')?.practice.bpm).toBe(123)
  })

  it('keeps two exercises apart, saving one though the other still fails', async () => {
    const app = await openWith('A', 'B')
    const put = failSaves()
    app.getState().setBpm(101)
    app.getState().openExercise('B')
    app.getState().setBpm(102)
    await savesDone()
    expect(app.getState().failedSaves).toEqual(['A', 'B'])
    put.mockRestore()
    const stillFailing = failSaves(({ id }) => id === 'A')
    expect(await app.getState().saveNow()).toBe(false)
    expect(app.getState().failedSaves).toEqual(['A'])
    stillFailing.mockRestore()
    expect(await app.getState().saveNow()).toBe(true)
    const reloaded = await reload()
    expect([inLibrary(reloaded, 'A')?.practice.bpm, inLibrary(reloaded, 'B')?.practice.bpm]).toEqual([101, 102])
  })

  it('names a copy that could not be saved', async () => {
    const app = await openWith('A')
    const put = failSaves()
    app.getState().duplicateOpenExercise()
    await savesDone()
    const { id } = app.getState().editor.exercise
    expect(app.getState().failedSaves).toEqual([id])
    put.mockRestore()
    expect(await app.getState().saveNow()).toBe(true)
    expect(inLibrary(await reload(), id)?.name).toBe('A (copy)')
  })

  it('forgets a deleted exercise, even with its save still under way', async () => {
    const app = await openWith('A', 'B')
    const put = failSaves()
    app.getState().setBpm(123)
    await savesDone()
    app.getState().deleteExercises(['A'])
    expect(app.getState().failedSaves).toEqual([])
    put.mockRestore()
    abortNextSave()
    app.getState().setBpm(99)
    app.getState().deleteExercises(['B'])
    expect(await app.getState().saveNow()).toBe(true)
    expect(app.getState().failedSaves).toEqual([])
    const ids = (await reload()).getState().library.map((e) => e.id)
    expect(ids).not.toContain('A')
    expect(ids).not.toContain('B')
  })

  it('takes an import that replaces it as its newest version', async () => {
    const app = await openWith('A')
    const put = failSaves()
    app.getState().setBpm(123)
    await savesDone()
    const imported = { ...newExercise({ id: 'A', now: 5 }), name: 'A from a file' }
    await app.getState().importExercises([imported], [], 'replace')
    await savesDone()
    expect(app.getState().failedSaves).toEqual(['A'])
    put.mockRestore()
    expect(await app.getState().saveNow()).toBe(true)
    const stored = inLibrary(await reload(), 'A')
    expect([stored?.name, stored?.practice.bpm]).toEqual(['A from a file', imported.practice.bpm])
  })

  it('is saved by an import that replaces it', async () => {
    const app = await openWith('A')
    const put = failSaves()
    app.getState().setBpm(123)
    await savesDone()
    put.mockRestore()
    await app.getState().importExercises([{ ...newExercise({ id: 'A', now: 5 }), name: 'A from a file' }], [], 'replace')
    await savesDone()
    expect(app.getState().failedSaves).toEqual([])
    expect(inLibrary(await reload(), 'A')?.name).toBe('A from a file')
  })

  it('keeps its edits through a move to a folder, whether or not that is stored', async () => {
    const app = await openWith('A')
    const folderId = app.getState().createFolder()
    const put = failSaves()
    app.getState().setBpm(123)
    await savesDone()
    app.getState().moveToFolder(['A'], folderId)
    await savesDone()
    expect(app.getState().failedSaves).toEqual(['A'])
    put.mockRestore()
    app.getState().moveToFolder(['A'], null)
    app.getState().moveToFolder(['A'], folderId)
    await savesDone()
    expect(app.getState().failedSaves).toEqual([])
    const stored = inLibrary(await reload(), 'A')
    expect([stored?.folderId, stored?.practice.bpm]).toEqual([folderId, 123])
  })

  it('keeps its edits when renamed from the Library, and still waits if that fails', async () => {
    const app = await openWith('A', 'B')
    const put = failSaves()
    app.getState().setBpm(123)
    app.getState().openExercise('B')
    app.getState().renameExercise('A', 'Line 7')
    await savesDone()
    expect(app.getState().failedSaves).toEqual(['A'])
    put.mockRestore()
    expect(await app.getState().saveNow()).toBe(true)
    const stored = inLibrary(await reload(), 'A')
    expect([stored?.name, stored?.practice.bpm]).toEqual(['Line 7', 123])
  })

  it('saves a change undone back to a new exercise, even if it is then moved', async () => {
    const app = await openWith('A')
    app.getState().createExercise()
    const { id } = app.getState().editor.exercise
    const { bpm } = app.getState().editor.exercise.practice
    const folderId = app.getState().createFolder()
    app.getState().setBpm(123)
    await savesDone()
    const put = failSaves()
    app.getState().setBpm(bpm)
    await savesDone()
    put.mockRestore()
    app.getState().moveToFolder([id], folderId)
    await savesDone()
    expect(app.getState().failedSaves).toEqual([])
    const stored = inLibrary(await reload(), id)
    expect([stored?.folderId, stored?.practice.bpm]).toEqual([folderId, bpm])
  })
})

describe('waiting for saves', () => {
  it('saves a slider drag that has not settled', async () => {
    const app = await openWith('A')
    app.getState().setBpm(123, { dragging: true })
    expect(await app.getState().saveNow()).toBe(true)
    expect(inLibrary(await reload(), 'A')?.practice.bpm).toBe(123)
  })

  it('says when that save fails, and names the exercise', async () => {
    const app = await openWith('A')
    failSaves()
    app.getState().setBpm(123, { dragging: true })
    expect(app.getState().failedSaves).toEqual([])
    expect(await app.getState().saveNow()).toBe(false)
    expect(app.getState().failedSaves).toEqual(['A'])
  })

  it('waits for an edit made while it waits', async () => {
    const app = await openWith('A')
    app.getState().setBpm(100)
    const saved = app.getState().saveNow()
    app.getState().setBpm(110, { dragging: true })
    expect(await saved).toBe(true)
    expect(inLibrary(await reload(), 'A')?.practice.bpm).toBe(110)
  })

  it("leaves the open exercise's drag alone when another is renamed", async () => {
    const app = await openWith('A', 'B')
    app.getState().setBpm(123, { dragging: true })
    app.getState().renameExercise('B', 'Line 8')
    expect(await app.getState().saveNow()).toBe(true)
    const reloaded = await reload()
    expect([inLibrary(reloaded, 'A')?.practice.bpm, inLibrary(reloaded, 'B')?.name]).toEqual([123, 'Line 8'])
  })

  it('has nothing to wait for, and reports no failure, when storage could not be opened', async () => {
    globalThis.indexedDB = { open: () => { throw new DOMException('Blocked', 'SecurityError') } } as unknown as IDBFactory
    const app = await reload()
    expect(app.getState().saving).toBe(false)
    app.getState().setBpm(123)
    app.getState().setBpm(124, { dragging: true })
    expect(await app.getState().saveNow()).toBe(true)
    expect(app.getState().failedSaves).toEqual([])
    expect(app.getState().editor.exercise.practice.bpm).toBe(124)
  })

  it('does not wait for a built-in exercise, which is never stored', async () => {
    const app = await openWith('A')
    const put = failSaves()
    app.getState().openExercise(exampleExercises()[0].id)
    app.getState().setBpm(60)
    expect(await app.getState().saveNow()).toBe(true)
    expect(app.getState().failedSaves).toEqual([])
    put.mockRestore()
  })
})

describe('with a newer version of an exercise stored since', () => {
  it("doesn't save an edit over it, and says the edit isn't saved", async () => {
    const app = await openWith('A', 'B')
    await writeRows(newerRow('A'))
    app.getState().setBpm(123)
    await savesDone()
    expect(app.getState().failedSaves).toEqual(['A'])
    expect(await app.getState().saveNow()).toBe(false)
    expect(app.getState().failedSaves).toEqual(['A'])
    expect(await storedRow('A')).toEqual(newerRow('A'))
    // The edit isn't stuck: it can be saved as a copy.
    app.getState().duplicateOpenExercise()
    expect(await app.getState().saveNow()).toBe(false)
    const { id } = app.getState().editor.exercise
    const reloaded = await reload()
    expect(inLibrary(reloaded, id)?.practice.bpm).toBe(123)
    expect(inLibrary(reloaded, 'A')).toBeUndefined()
  })

  it('moves nothing of a batch with it in, and then saves the others one by one', async () => {
    const app = await openWith('A', 'B', 'C')
    const folderId = app.getState().createFolder()
    const put = failSaves()
    app.getState().renameExercise('A', 'Line 1')
    app.getState().renameExercise('B', 'Line 2')
    await savesDone()
    put.mockRestore()
    await writeRows(newerRow('A'))
    const before = await storedRows()
    app.getState().moveToFolder(['A', 'B', 'C'], folderId)
    await savesDone()
    expect(await storedRows()).toEqual(before)
    expect(app.getState().failedSaves).toEqual(['A', 'B'])
    expect(await app.getState().saveNow()).toBe(false)
    expect(app.getState().failedSaves).toEqual(['A'])
    expect(await storedRow('A')).toEqual(newerRow('A'))
    expect(await storedRow('B')).toMatchObject({ name: 'Line 2', folderId })
  })

  it('leaves it stored when the one in the Library is deleted', async () => {
    const app = await openWith('A', 'B')
    await writeRows(newerRow('A'))
    app.getState().deleteExercises(['A', 'B'])
    await savesDone()
    expect(await storedRows()).toEqual([newerRow('A')])
  })
})

describe('launching on exercises from an older version', () => {
  it('brings them all up to date once, and back again if an older tab stores one', async () => {
    await reload()
    await writeRows(v12Row('A'), v12Row('B'), v12Row('C'))
    const app = await reload()
    expect(app.getState().library.map((e) => e.id).sort()).toEqual(['A', 'B', 'C'])
    // The one opened is also stored with when that was.
    const untimed = async () => (await storedRows()).map((row) => ({ ...row, lastOpened: 1 }))
    const migrated = ['A', 'B', 'C'].map((id) => kitExercise(id))
    expect(await untimed()).toEqual(migrated)
    await reload()
    expect(await untimed()).toEqual(migrated)

    const edited: StoredRow = { ...v12Row('B'), name: 'Edited in the older tab' }
    await writeRows(edited)
    const again = await reload()
    expect(await untimed()).toEqual([migrated[0], { ...migrated[1], name: 'Edited in the older tab' }, migrated[2]])
    expect(inLibrary(again, 'B')).toMatchObject({ name: 'Edited in the older tab', instrument: 'drum-kit', schemaVersion: SCHEMA_VERSION })
  })

  it('runs without saving, and changes nothing stored, when one of them cannot be brought up to date', async () => {
    await reload()
    const before = [v12Row('A'), { id: 'B', schemaVersion: 1, voice: 'bass', bars: [{ items: [null] }] }, v12Row('C')]
    await writeRows(...before)
    const app = await reload()
    expect(app.getState().saving).toBe(false)
    app.getState().setBpm(123)
    expect(await app.getState().saveNow()).toBe(true)
    expect(app.getState().failedSaves).toEqual([])
    expect(await storedRows()).toEqual(before)
  })
})
