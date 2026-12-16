// Persistence: exercises, folders, device settings and the built-ins' clean runs in IndexedDB. Only the app store calls this.

import type { DBSchema, IDBPDatabase, IDBPObjectStore } from 'idb'
import { openDB } from 'idb'
import type { CleanRun, DeviceSettings, Exercise, Folder, StoredExercise } from '@/core'
import { SCHEMA_VERSION, deviceSettingsFrom, migrateExercise } from '@/core'

/** A write either stores all it was given or, if it rejects, nothing. */
export interface ExerciseRepository {
  /** The library: every exercise but those from a newer version of the app. */
  list(): Promise<Exercise[]>
  /** Every exercise, those from a newer version too, for an import to check itself against. */
  listStored(): Promise<StoredExercise[]>
  get(id: string): Promise<Exercise | undefined>
  /** Rejects rather than replace an exercise stored by a newer version, as `putMany` does. */
  put(exercise: Exercise): Promise<void>
  putMany(exercises: Exercise[]): Promise<void>
  /** Leaves one stored by a newer version where it is, and deletes the rest. */
  deleteMany(ids: string[]): Promise<void>
}

export interface FolderRepository {
  list(): Promise<Folder[]>
  put(folder: Folder): Promise<void>
  delete(id: string): Promise<void>
}

export interface DeviceSettingsStore {
  load(): Promise<DeviceSettings>
  save(settings: DeviceSettings): Promise<void>
}

/** The clean runs of the built-in exercises, which aren't stored themselves, by exercise id. */
export interface BuiltInCleanRunStore {
  all(): Promise<Record<string, CleanRun[]>>
  put(id: string, runs: CleanRun[]): Promise<void>
}

export interface AppStorage {
  exercises: ExerciseRepository
  folders: FolderRepository
  device: DeviceSettingsStore
  builtInCleanRuns: BuiltInCleanRunStore
}

interface Schema extends DBSchema {
  exercises: { key: string; value: Exercise }
  // Added in database version 2.
  folders: { key: string; value: Folder }
  // One record, under the key 'device'. Partial: settings added later fall back to their defaults.
  settings: { key: 'device'; value: Partial<DeviceSettings> }
  // Added in database version 3: an example's or a rudiment's clean runs, under its id.
  builtInCleanRuns: { key: string; value: CleanRun[] }
}

type Db = IDBPDatabase<Schema>

/**
 * Opens the database, bringing any exercise stored by an older app version up to date. One from a
 * newer version (an older cached copy of the app) is left alone and kept out of the library, and
 * no write replaces it. If one can't be brought up to date, none is, and this rejects.
 */
export async function openStorage(): Promise<AppStorage> {
  const db = await openDB<Schema>('syncopate', 3, {
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        db.createObjectStore('exercises', { keyPath: 'id' })
        db.createObjectStore('settings')
      }
      if (oldVersion < 2) db.createObjectStore('folders', { keyPath: 'id' })
      if (oldVersion < 3) db.createObjectStore('builtInCleanRuns')
    },
  })
  await migrateStored(db)
  return {
    exercises: exerciseRepository(db),
    folders: folderRepository(db),
    device: deviceSettingsStore(db),
    builtInCleanRuns: builtInCleanRunStore(db),
  }
}

const migrateStored = (db: Db) =>
  allOrNothing(db, async (store) => {
    for (const stored of await store.getAll()) {
      if (!isNewer(stored) && stored.schemaVersion !== SCHEMA_VERSION) await store.put(migrateExercise(stored))
    }
  })

const isNewer = (exercise: Exercise) => exercise.schemaVersion > SCHEMA_VERSION

/**
 * Changes the stored exercises in one transaction. If `write` fails partway, what it had written is
 * undone: left to itself the transaction would commit it.
 */
async function allOrNothing(db: Db, write: (store: IDBPObjectStore<Schema, ['exercises'], 'exercises', 'readwrite'>) => Promise<void>) {
  const tx = db.transaction('exercises', 'readwrite')
  try {
    await write(tx.store)
  } catch (error) {
    try {
      tx.abort()
    } catch {
      // A failed request has aborted it already.
    }
    await tx.done.catch(() => {})
    throw error
  }
  await tx.done
}

function exerciseRepository(db: Db): ExerciseRepository {
  /** As the next launch would store them: an older tab may have put back one in its own version. */
  const upToDate = async () => (await db.getAll('exercises')).map((e) => (isNewer(e) ? e : migrateExercise(e)))
  /** The check is in the write's own transaction, so a newer app in another tab can't get in between. */
  const putMany = (exercises: Exercise[]) =>
    allOrNothing(db, async (store) => {
      const replaced = await Promise.all(exercises.map((e) => store.get(e.id)))
      const newer = replaced.find((e) => e && isNewer(e))
      if (newer) throw new Error(`Exercise ${newer.id} was stored by a newer version of the app`)
      // `async`, so a put that throws at once still leaves the others' failures handled.
      await Promise.all(exercises.map(async (e) => store.put(e)))
    })
  return {
    list: async () => (await upToDate()).filter((e) => !isNewer(e)),
    listStored: upToDate,
    get: async (id) => {
      const exercise = await db.get('exercises', id)
      return exercise && !isNewer(exercise) ? exercise : undefined
    },
    put: (exercise) => putMany([exercise]),
    putMany,
    deleteMany: (ids) =>
      allOrNothing(db, async (store) => {
        const found = await Promise.all(ids.map((id) => store.get(id)))
        await Promise.all(found.map((e) => e && !isNewer(e) && store.delete(e.id)))
      }),
  }
}

function folderRepository(db: Db): FolderRepository {
  return {
    list: () => db.getAll('folders'),
    put: async (folder) => {
      await db.put('folders', folder)
    },
    delete: (id) => db.delete('folders', id),
  }
}

function deviceSettingsStore(db: Db): DeviceSettingsStore {
  return {
    load: async () => deviceSettingsFrom(await db.get('settings', 'device')),
    save: async (settings) => {
      await db.put('settings', settings, 'device')
    },
  }
}

function builtInCleanRunStore(db: Db): BuiltInCleanRunStore {
  return {
    all: async () => {
      const tx = db.transaction('builtInCleanRuns')
      const [ids, runs] = await Promise.all([tx.store.getAllKeys(), tx.store.getAll(), tx.done])
      return Object.fromEntries(ids.map((id, index) => [id, runs[index]]))
    },
    put: async (id, runs) => {
      await db.put('builtInCleanRuns', runs, id)
    },
  }
}
