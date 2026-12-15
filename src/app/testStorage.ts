// For tests: reads and writes the stored exercises past the repository, as another tab would.

import { openDB } from 'idb'
import type { KitExercise, StoredExercise } from '@/core'
import { SCHEMA_VERSION, newExercise } from '@/core'

/** Any stored exercise, as it is: an older app's, or one only a newer app can read. */
export interface StoredRow {
  id: string
  schemaVersion: number
  instrument?: string
  [field: string]: unknown
}

/** Stores rows as they are. The app has to have made the database already. */
export async function writeRows(...rows: StoredExercise[]) {
  const db = await openDB('syncopate', 3)
  for (const row of rows) await db.put('exercises', row)
  db.close()
}

/** Every stored row as it is, in id order. */
export async function storedRows(): Promise<StoredRow[]> {
  const db = await openDB('syncopate', 3)
  const rows = await db.getAll('exercises')
  db.close()
  return rows
}

export const storedRow = async (id: string) => (await storedRows()).find((row) => row.id === id)

/** A kit exercise named as its id, with a change of its own so it isn't an unchanged new one. */
export const kitExercise = (id: string, now = 1): KitExercise => ({ ...newExercise({ id, now }), name: id })

/** The same as version 12 stored it: untagged. */
export function v12Row(id: string): StoredRow {
  const { instrument: _, ...rest } = kitExercise(id)
  return { ...rest, schemaVersion: 12 }
}

/** An exercise only a newer app can read. */
export const newerRow = (id: string): StoredRow => ({ id, schemaVersion: SCHEMA_VERSION + 1, instrument: 'cajon', slaps: [1, 2] })
