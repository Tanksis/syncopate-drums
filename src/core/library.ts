// Library rules: which exercise opens (at launch or after a delete), leftover examples, list order, filter, duplicate and discard.

import type { DeviceSettings, Exercise, ExerciseInstrument, KitExercise, TimeSignature } from './model'
import { isKitExercise, newDarbukaExercise, newExercise } from './model'
import { builtInExercises, copyExample, exampleExercises, isBuiltIn } from './examples'
import { rhythmExercises } from './rhythms'

/**
 * The exercise to open on an instrument: at launch, on switching to it, and once the open one is
 * deleted. It's the one last open on it (`lastOpenedId`) if it still exists, a built-in one among
 * them, otherwise the most recently opened.
 *
 * With none of those, and the first time it's opened, the darbuka starts on Maqsum. The kit gives
 * null, a fresh device's included, where a new Untitled exercise opens instead: a first visit starts
 * on an empty sheet that teaches (ADR 0020).
 */
export function exerciseToOpenOn(instrument: ExerciseInstrument, library: readonly Exercise[], lastOpenedId: string | null): Exercise | null {
  const onInstrument = (e: Exercise) => e.instrument === instrument
  const own = library.filter(onInstrument)
  const last = [...builtInExercises().filter(onInstrument), ...own].find((e) => e.id === lastOpenedId)
  if (last) return last
  const latest = own.reduce<Exercise | null>((latest, e) => (latest === null || e.lastOpened > latest.lastOpened ? e : latest), null)
  if (instrument === 'drum-kit') return latest
  const [maqsum] = rhythmExercises()
  return (lastOpenedId === null ? null : latest) ?? maqsum
}

export type InstrumentCounts = Record<ExerciseInstrument, number>

/** How many of these exercises are for each instrument. */
export function countByInstrument(exercises: readonly Pick<Exercise, 'instrument'>[]): InstrumentCounts {
  const on = (instrument: ExerciseInstrument) => exercises.filter((e) => e.instrument === instrument).length
  return { 'drum-kit': on('drum-kit'), darbuka: on('darbuka') }
}

/** The instrument to launch on: the one the exercise last open of all was for, even if it's gone since. */
export function instrumentAtLaunch({ lastOpenedId, lastOpenedIds }: Pick<DeviceSettings, 'lastOpenedId' | 'lastOpenedIds'>): ExerciseInstrument {
  return lastOpenedId !== null && lastOpenedId === lastOpenedIds.darbuka ? 'darbuka' : 'drum-kit'
}

/** New's exercise on the kit: a new Untitled one in the open exercise's folder, so the drummer stays on the same page. */
export function newExerciseBeside(open: Exercise, { id, now }: { id: string; now: number }): KitExercise {
  return newExercise({ id, now, folderId: open.folderId })
}

/**
 * Whether an exercise is still exactly as New made it, in whichever folder: one bar of rests (a
 * darbuka's in either time signature), the default name and the default settings. Such an exercise is
 * discarded when the drummer leaves it.
 */
export function isUnchangedNew(exercise: Exercise): boolean {
  const { id, lastOpened: now, folderId } = exercise
  return sameValue(exercise, isKitExercise(exercise) ? newExercise({ id, now, folderId }) : newDarbukaExercise({ id, now, folderId, timeSignature: exercise.timeSignature }))
}

/**
 * The stored exercises that are still exactly an example as the first-run-examples build added it
 * to the library (same name, bars, sticking, lead hand and practice settings, under any id), in
 * list order. The built-in examples replace them, so launch deletes them; one the drummer changed
 * is theirs and stays (ADR 0008). Those examples were all the kit's, so a darbuka exercise never is one.
 */
export function leftoverExamples(stored: readonly Exercise[]): string[] {
  const content = ({ name, bars, sticking, leadHand, practice }: KitExercise) => ({ name, bars, sticking, leadHand, practice })
  const examples = exampleExercises().map(content)
  return stored.filter((e) => isKitExercise(e) && examples.some((example) => sameValue(content(e), example))).map((e) => e.id)
}

/** Deep equality of plain data, whatever order its keys were written in. */
function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const keysA = Object.keys(a)
  const keysB = Object.keys(b)
  return (
    keysA.length === keysB.length &&
    keysA.every((key) => sameValue((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]))
  )
}

/**
 * A copy under a new id, named "<name> (copy)", with the same content and practice settings, in its
 * original's folder. A built-in exercise's copy is Copy to Library's, an ordinary exercise without
 * the "Example: " prefix, in no folder.
 */
export function duplicateExercise<E extends Exercise>(exercise: E, { id, now }: { id: string; now: number }): E {
  if (isBuiltIn(exercise.id)) return copyExample(exercise, { id, now, folderId: null })
  // A copy is practised afresh.
  const copy = { ...exercise, id, name: `${exercise.name} (copy)`, lastOpened: now }
  delete copy.cleanRuns
  return copy
}

/** The exercises whose name contains the filter text anywhere, ignoring case, in list order. */
export function filterByName<E extends Pick<Exercise, 'name'>>(list: E[], filter: string): E[] {
  const needle = filter.toLowerCase()
  return list.filter((e) => e.name.toLowerCase().includes(needle))
}

/** The phone library's filters (ticket 16): the name, a book, a time signature, and most recent first. */
export interface CardFilters {
  name: string
  /** A folder's id, `'none'` for those in no folder, or `'all'`. */
  book: string
  timeSignature: TimeSignature | 'all'
  recent: boolean
}

/**
 * The exercises the phone library's cards show: those whose name contains the filter text, in the
 * book and time signature chosen, in list order or, `recent`, most recently opened first.
 */
export function filterCards<E extends Pick<Exercise, 'name' | 'folderId' | 'timeSignature' | 'lastOpened'>>(list: E[], filters: CardFilters): E[] {
  const kept = filterByName(list, filters.name).filter(
    (e) =>
      (filters.book === 'all' || (filters.book === 'none' ? e.folderId === null : e.folderId === filters.book)) &&
      (filters.timeSignature === 'all' || e.timeSignature === filters.timeSignature),
  )
  return filters.recent ? kept.sort((a, b) => b.lastOpened - a.lastOpened) : kept
}

/**
 * The library list as the session starts: most recently opened first. The order then stays put
 * while the app is open (see `updatedInPlace`), except that new exercises go on top.
 */
export function launchListOrder<E extends Pick<Exercise, 'lastOpened'>>(library: E[]): E[] {
  return [...library].sort((a, b) => b.lastOpened - a.lastOpened)
}

/** The list with an exercise created this session on top. */
export function addedOnTop<E extends Pick<Exercise, 'id'>>(list: E[], exercise: E): E[] {
  return [exercise, ...list.filter((e) => e.id !== exercise.id)]
}

/** The list with an exercise's newer version in its old place, so the order doesn't jump. */
export function updatedInPlace<E extends Pick<Exercise, 'id'>>(list: E[], exercise: E): E[] {
  return list.map((e) => (e.id === exercise.id ? exercise : e))
}
