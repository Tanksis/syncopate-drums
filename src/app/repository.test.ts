import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { openDB } from 'idb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SCHEMA_VERSION, newDarbukaExercise } from '@/core'
import { openStorage } from './repository'
import type { StoredRow } from './testStorage'
import { kitExercise as kit, newerRow as newer, storedRows as rows, v12Row as v12, writeRows as write } from './testStorage'

beforeEach(async () => {
  globalThis.indexedDB = new IDBFactory()
  // The first launch makes the stores.
  await openStorage()
})

afterEach(() => vi.restoreAllMocks())

describe('an exercise stored by a newer version', () => {
  it('is not replaced by a put', async () => {
    const { exercises } = await openStorage()
    await write(newer('A'))
    await expect(exercises.put(kit('A'))).rejects.toThrow('newer version')
    expect(await rows()).toEqual([newer('A')])
  })

  it('is not replaced by a putMany, which then writes nothing at all', async () => {
    const { exercises } = await openStorage()
    await exercises.put(kit('C'))
    await write(newer('B'))
    await expect(exercises.putMany([kit('A'), kit('B'), { ...kit('C'), name: 'Changed' }])).rejects.toThrow('newer version')
    expect(await rows()).toEqual([newer('B'), kit('C')])
  })

  it('is left alone by a delete, which still takes the others', async () => {
    const { exercises } = await openStorage()
    await exercises.putMany([kit('A'), kit('B')])
    await write(newer('A'))
    await exercises.deleteMany(['A', 'B', 'gone'])
    expect(await rows()).toEqual([newer('A')])
  })

  it('is kept out of the library, but not out of what an import has to know of', async () => {
    const { exercises } = await openStorage()
    await write(newer('A'), kit('B'))
    expect((await exercises.list()).map((e) => e.id)).toEqual(['B'])
    expect(await exercises.get('A')).toBeUndefined()
    expect((await exercises.listStored()).map((e) => [e.id, e.schemaVersion, e.instrument])).toEqual([
      ['A', SCHEMA_VERSION + 1, 'cajon'],
      ['B', SCHEMA_VERSION, 'drum-kit'],
    ])
  })
})

describe('storing several exercises', () => {
  it('stores none of them when one fails', async () => {
    const { exercises } = await openStorage()
    const put = IDBObjectStore.prototype.put
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, value) {
      if (value.id === 'B') throw new DOMException('No room left', 'QuotaExceededError')
      return put.call(this, value)
    })
    await expect(exercises.putMany([kit('A'), kit('B')])).rejects.toThrow('No room left')
    expect(await rows()).toEqual([])
  })

  it('has nothing to do for none', async () => {
    const { exercises } = await openStorage()
    await exercises.putMany([])
    expect(await rows()).toEqual([])
  })
})

describe('bringing stored exercises up to date', () => {
  it('reads one an older tab has put back since as the kit exercise it is', async () => {
    const { exercises } = await openStorage()
    await write(v12('A'))
    expect(await exercises.listStored()).toEqual([kit('A')])
    expect(await exercises.list()).toEqual([kit('A')])
    // Only the next launch stores it so.
    expect(await rows()).toEqual([v12('A')])
    await openStorage()
    expect(await rows()).toEqual([kit('A')])
  })

  it('changes nothing in storage when one of them cannot be migrated', async () => {
    // Version 1's bass drum exercises are read note by note, and this one's isn't a note.
    const broken: StoredRow = { id: 'B', schemaVersion: 1, voice: 'bass', bars: [{ items: [null] }] }
    const before = [v12('A'), broken, v12('C'), newer('D')]
    await write(...before)
    await expect(openStorage()).rejects.toThrow()
    expect(await rows()).toEqual(before)
  })

  it('leaves the darbuka and newer exercises as they are, and keeps the database at version 3', async () => {
    const darbuka = newDarbukaExercise({ id: 'A', now: 1, timeSignature: '4/4' })
    await write({ ...darbuka }, v12('B'), newer('C'))
    await openStorage()
    expect(await rows()).toEqual([darbuka, kit('B'), newer('C')])
    const db = await openDB('syncopate')
    expect(db.version).toBe(3)
    expect([...db.objectStoreNames]).toEqual(['builtInCleanRuns', 'exercises', 'folders', 'settings'])
  })
})
