import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { openDB } from 'idb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DarbukaExercise, Exercise, Folder, ImportChoice } from '@/core'
import { countByInstrument, exportFile, newDarbukaExercise, parseImport } from '@/core'
import { kitExercise, newerRow, storedRow, storedRows, writeRows } from './testStorage'

type Store = typeof import('./store')
type App = Store['useAppStore']

/** Opens the app on what's stored. Importing the store afresh is a reload. */
async function reload(): Promise<App> {
  vi.resetModules()
  const { launchApp, useAppStore } = await import('./store')
  await launchApp()
  return useAppStore
}

/** A two-bar darbuka exercise with a held Ka and a silent bar, practised in a loop. */
const darbuka = (id: string): DarbukaExercise => ({
  ...newDarbukaExercise({ id, now: 1, timeSignature: '4/4' }),
  name: id,
  leadHand: 'L',
  bars: [{ attacks: [{ stroke: 'D', position: 0, length: 2 }, { stroke: 'K', position: 4, length: 5 }] }, { attacks: [] }],
  practice: { bpm: 100, normalBpm: 90, loopRange: { first: 0, last: 1 } },
  cleanRuns: [{ bpm: 90, at: 5 }],
})

/** Imports, waits for it to be stored, and counts what it took for both instruments. */
async function importAll(app: App, incoming: Exercise[], choice: ImportChoice, folders: Folder[] = []) {
  const counts = await app.getState().importExercises(incoming, folders, choice)
  await app.getState().saveNow()
  return counts['drum-kit'] + counts.darbuka
}

const named = (app: App, name: string) => app.getState().library.filter((e) => e.name === name)

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => vi.restoreAllMocks())

describe('an import over an exercise from a newer version, which the Library hides', () => {
  const file = [{ ...kitExercise('A'), name: 'From the file' }]

  async function openOnNewer() {
    await reload()
    await writeRows(newerRow('A'))
    return reload()
  }

  it('counts it, and not as one Replace can replace', async () => {
    const app = await openOnNewer()
    expect(named(app, 'A')).toEqual([])
    expect(await app.getState().importConflicts(file)).toEqual({ total: 1, replaceable: 0 })
  })

  it.each(['replace', 'keepBoth'] as const)('keeps a copy with %s', async (choice) => {
    const app = await openOnNewer()
    expect(await importAll(app, file, choice)).toBe(1)
    expect(await storedRow('A')).toEqual(newerRow('A'))
    const copy = (await storedRows()).find((row) => row.name === 'From the file')!
    expect(copy.id).not.toBe('A')
    expect(copy).toEqual({ ...file[0], id: copy.id })
    expect(named(await reload(), 'From the file').map((e) => e.id)).toEqual([copy.id])
  })

  it('stores nothing with skip', async () => {
    const app = await openOnNewer()
    const before = await storedRows()
    expect(await importAll(app, file, 'skip')).toBe(0)
    expect(await storedRows()).toEqual(before)
  })

  it('reads storage again for the choice, in case one turned newer while the dialog was open', async () => {
    const app = await reload()
    await importAll(app, [kitExercise('A')], 'skip')
    expect(await app.getState().importConflicts(file)).toEqual({ total: 1, replaceable: 1 })
    await writeRows(newerRow('A'))
    expect(await importAll(app, file, 'replace')).toBe(1)
    expect(app.getState().failedSaves).toEqual([])
    expect(await storedRow('A')).toEqual(newerRow('A'))
    expect(named(await reload(), 'From the file')).toHaveLength(1)
  })

  it('says none of it is saved if one turned newer at the last moment, and a retry saves the rest', async () => {
    const app = await reload()
    const otherTab = await openDB('syncopate', 3)
    const getAll = IDBObjectStore.prototype.getAll
    vi.spyOn(IDBObjectStore.prototype, 'getAll').mockImplementationOnce(function (this: IDBObjectStore) {
      const request = getAll.call(this)
      // In line behind this read, and so ahead of the import's write.
      void otherTab.put('exercises', newerRow('A'))
      return request
    })
    await app.getState().importExercises([...file, kitExercise('B')], [], 'replace')
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(await storedRow('A')).toEqual(newerRow('A'))
    expect(await storedRow('B')).toBeUndefined()
    expect(app.getState().failedSaves).toEqual(['A', 'B'])
    expect(await app.getState().saveNow()).toBe(false)
    expect(app.getState().failedSaves).toEqual(['A'])
    expect(await storedRow('A')).toEqual(newerRow('A'))
    expect(await storedRow('B')).toEqual(kitExercise('B'))
    otherTab.close()
  })
})

describe('an import over an exercise of the other instrument', () => {
  it.each([
    ['a kit exercise', kitExercise('A'), { ...darbuka('A'), name: 'From the file' }],
    ['a darbuka exercise', darbuka('A'), { ...kitExercise('A'), name: 'From the file' }],
  ])('never replaces %s', async (_, held, incoming) => {
    const app = await reload()
    await importAll(app, [held], 'skip')
    expect(await app.getState().importConflicts([incoming])).toEqual({ total: 1, replaceable: 0 })
    expect(await importAll(app, [incoming], 'replace')).toBe(1)
    const reloaded = await reload()
    expect(named(reloaded, 'A').map((e) => e.instrument)).toEqual([held.instrument])
    expect(named(reloaded, 'From the file').map((e) => e.instrument)).toEqual([incoming.instrument])
    expect(named(reloaded, 'From the file')[0].id).not.toBe('A')
  })
})

describe('an import of both instruments, filed in folders', () => {
  const book: Folder = { id: 'file-book', name: 'Book' }
  const iqa: Folder = { id: 'file-iqa', name: 'Iqa' }
  const fromFile = (exercise: Exercise, folder: Folder): Exercise => ({ ...exercise, name: `${exercise.id} (file)`, folderId: folder.id })
  const incoming = [
    fromFile(kitExercise('kit'), book),
    fromFile(darbuka('darbuka'), iqa),
    fromFile(darbuka('was-kit'), iqa),
    fromFile(kitExercise('newer'), book),
    fromFile(darbuka('fresh'), book),
  ]

  /** Imports over one of each kind of conflict, reloads, and lists every exercise with its folder's name. */
  async function afterImport(choice: ImportChoice) {
    const first = await reload()
    first.getState().renameFolder(first.getState().createFolder(), 'book')
    await importAll(first, [kitExercise('kit'), darbuka('darbuka'), kitExercise('was-kit')], 'skip')
    await writeRows(newerRow('newer'))
    const app = await reload()
    expect(await app.getState().importConflicts(incoming)).toEqual({ total: 4, replaceable: 2 })
    const count = await importAll(app, incoming, choice, [book, iqa])
    const { library, folders } = (await reload()).getState()
    expect(await storedRow('newer')).toEqual(newerRow('newer'))
    // Those told apart by name; a copy's id is its own.
    const ids = ['kit', 'darbuka', 'was-kit', 'newer', 'fresh']
    const folderOf = (e: Exercise) => folders.find((f) => f.id === e.folderId)?.name ?? '-'
    const listed = library.map((e) => `${e.name} in ${folderOf(e)}, ${ids.includes(e.id) ? 'same id' : 'copy'}`)
    return { count, listed: listed.sort() }
  }

  it('replaces what it can and keeps the rest as copies with Replace', async () => {
    expect(await afterImport('replace')).toEqual({
      count: 5,
      listed: [
        'darbuka (file) in Iqa, same id',
        'fresh (file) in book, same id',
        'kit (file) in book, same id',
        'newer (file) in book, copy',
        'was-kit (file) in Iqa, copy',
        'was-kit in -, same id',
      ],
    })
  })

  it('keeps copies of them all with Keep both', async () => {
    expect(await afterImport('keepBoth')).toEqual({
      count: 5,
      listed: [
        'darbuka (file) in Iqa, copy',
        'darbuka in -, same id',
        'fresh (file) in book, same id',
        'kit (file) in book, copy',
        'kit in -, same id',
        'newer (file) in book, copy',
        'was-kit (file) in Iqa, copy',
        'was-kit in -, same id',
      ],
    })
  })

  it('takes only the new one with Skip', async () => {
    expect(await afterImport('skip')).toEqual({
      count: 1,
      listed: ['darbuka in -, same id', 'fresh (file) in book, same id', 'kit in -, same id', 'was-kit in -, same id'],
    })
  })

  it('takes a backup of everything to another device whole', async () => {
    const first = await reload()
    await importAll(first, incoming, 'skip', [book, iqa])
    const { library, folders } = (await reload()).getState()
    // What Export all downloads.
    const json = JSON.stringify(exportFile(library, folders))

    globalThis.indexedDB = new IDBFactory()
    const second = await reload()
    const parsed = parseImport(json)
    if (!parsed.ok) throw new Error(parsed.reason)
    expect(await second.getState().importConflicts(parsed.exercises)).toEqual({ total: 0, replaceable: 0 })
    expect(await importAll(second, parsed.exercises, 'skip', parsed.folders)).toBe(5)
    // The folders are made anew there, so they're told by name. Opening one only changes when that was.
    const filedByName = (exercises: Exercise[], all: Folder[]) =>
      exercises.map((e) => ({ ...e, lastOpened: 0, folderId: all.find((f) => f.id === e.folderId)?.name })).sort((a, b) => a.id.localeCompare(b.id))
    const restored = (await reload()).getState()
    expect(restored.library).toHaveLength(5)
    expect(filedByName(restored.library, restored.folders)).toEqual(filedByName(library, folders))
  })
})

describe('an import, and what is stored', () => {
  it('counts an exercise of this session that is not stored yet', async () => {
    const app = await reload()
    app.getState().createExercise()
    const open = app.getState().editor.exercise
    expect(await storedRow(open.id)).toBeUndefined()
    const file = [{ ...open, name: 'From the file' }]
    expect(await app.getState().importConflicts(file)).toEqual({ total: 1, replaceable: 1 })
    expect(await importAll(app, file, 'replace')).toBe(1)
    expect(app.getState().editor.exercise.name).toBe('From the file')
    expect(named(await reload(), 'From the file')).toHaveLength(1)
  })

  it('goes by the session alone when storage could not be opened', async () => {
    globalThis.indexedDB = { open: () => { throw new DOMException('Blocked', 'SecurityError') } } as unknown as IDBFactory
    const app = await reload()
    expect(app.getState().saving).toBe(false)
    expect(await importAll(app, [kitExercise('A')], 'skip')).toBe(1)
    expect(await app.getState().importConflicts([kitExercise('A')])).toEqual({ total: 1, replaceable: 1 })
    expect(await importAll(app, [kitExercise('A')], 'keepBoth')).toBe(1)
    expect(named(app, 'A')).toHaveLength(2)
    expect(await app.getState().saveNow()).toBe(true)
    expect(app.getState().failedSaves).toEqual([])
  })

  it('imports nothing, not even a folder, when storage cannot be read', async () => {
    const app = await reload()
    await importAll(app, [kitExercise('A')], 'skip')
    const { library, folders, device } = app.getState()
    const before = await storedRows()
    const getAll = vi.spyOn(IDBObjectStore.prototype, 'getAll').mockImplementation(() => {
      throw new DOMException('Lost', 'UnknownError')
    })
    const folder = { id: 'f', name: 'Book' }
    await expect(app.getState().importConflicts([kitExercise('A')])).rejects.toThrow('Lost')
    await expect(app.getState().importExercises([{ ...kitExercise('B'), folderId: 'f' }], [folder], 'replace')).rejects.toThrow('Lost')
    getAll.mockRestore()
    expect(app.getState()).toMatchObject({ library, folders, device, failedSaves: [] })
    expect(await storedRows()).toEqual(before)
    expect((await reload()).getState().folders).toEqual([])
  })

  it('names the new exercises it could not store, until a retry stores them', async () => {
    const app = await reload()
    const actualPut = IDBObjectStore.prototype.put
    const put = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, value, key) {
      if (this.name === 'exercises') throw new DOMException('No room left', 'QuotaExceededError')
      return key === undefined ? actualPut.call(this, value) : actualPut.call(this, value, key)
    })
    await importAll(app, [kitExercise('A'), darbuka('B')], 'skip')
    expect(app.getState().failedSaves).toEqual(['A', 'B'])
    put.mockRestore()
    expect(await app.getState().saveNow()).toBe(true)
    expect(app.getState().failedSaves).toEqual([])
    expect(await storedRows()).toEqual([kitExercise('A'), darbuka('B')])
  })

  it('keeps an edit made while it reads storage, unless it replaces it', async () => {
    const app = await reload()
    await importAll(app, [kitExercise('A'), kitExercise('B')], 'skip')
    app.getState().openExercise('A')
    const importing = app.getState().importExercises([{ ...kitExercise('B'), name: 'From the file' }], [], 'replace')
    app.getState().setBpm(123)
    await importing
    await app.getState().saveNow()
    const reloaded = await reload()
    expect(named(reloaded, 'A')[0].practice.bpm).toBe(123)
    expect(named(reloaded, 'From the file').map((e) => e.id)).toEqual(['B'])
  })

  it('takes a file picked twice at once only once', async () => {
    const app = await reload()
    const file = [kitExercise('A'), darbuka('B')]
    const { importExercises } = app.getState()
    expect(await Promise.all([importExercises(file, [], 'skip'), importExercises(file, [], 'skip')])).toEqual([
      countByInstrument(file),
      { 'drum-kit': 0, darbuka: 0 },
    ])
    await app.getState().saveNow()
    expect(await storedRows()).toEqual(file)
  })
})
