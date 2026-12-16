import { describe, expect, it } from 'vitest'
import type { CardFilters } from './library'
import { filterCards } from './library'
import type { DarbukaExercise, DarbukaTimeSignature, TimeSignature } from './model'
import {
  applyEdit,
  copyExample,
  countByInstrument,
  duplicateExercise,
  exampleExercises,
  exerciseToOpenOn,
  filterByName,
  instrumentAtLaunch,
  launchListOrder,
  leftoverExamples,
  addedOnTop,
  updatedInPlace,
  isUnchangedNew,
  newDarbukaExercise,
  newEditorState,
  newExercise,
  newExerciseBeside,
  rhythmExercises,
  withBpm,
  withLoopRange,
  withNormalBpm,
} from './index'

const kit = (id: string, now: number) => newExercise({ id, now })
const darbuka = (id: string, now: number) => newDarbukaExercise({ id, now, timeSignature: '4/4' })
const paradiddles = kit('paradiddles', 300)
const syncopation = kit('syncopation-p38', 900)
const triplets = kit('triplets', 500)
const ayyoub = darbuka('ayyoub', 950)
const wahda = darbuka('wahda', 400)
const kits = [paradiddles, syncopation, triplets]
const library = [ayyoub, ...kits, wahda]

describe('the exercise opened on the kit', () => {
  it('is the one last open on it', () => {
    expect(exerciseToOpenOn('drum-kit', library, 'triplets')).toBe(triplets)
  })

  it("is the kit's most recently opened one when that one is gone, or none was", () => {
    expect(exerciseToOpenOn('drum-kit', library, 'deleted')).toBe(syncopation)
    expect(exerciseToOpenOn('drum-kit', library, null)).toBe(syncopation)
  })

  it('is the example that was open, under its fixed id', () => {
    const [, comping] = exampleExercises()
    expect(exerciseToOpenOn('drum-kit', library, 'example:jazz-comping')).toEqual(comping)
    expect(exerciseToOpenOn('drum-kit', [], 'example:jazz-comping')).toEqual(comping)
  })

  it('is none without a kit exercise, a fresh device included, so a new Untitled exercise opens', () => {
    expect(exerciseToOpenOn('drum-kit', [], null)).toBeNull()
    expect(exerciseToOpenOn('drum-kit', [ayyoub], 'deleted')).toBeNull()
  })

  it('is never a darbuka one, even by its id', () => {
    expect(exerciseToOpenOn('drum-kit', library, 'ayyoub')).toBe(syncopation)
    expect(exerciseToOpenOn('drum-kit', library, 'rhythm:maqsum')).toBe(syncopation)
  })
})

describe('the exercise opened on the darbuka', () => {
  const [maqsum, , , malfuf] = rhythmExercises()

  it('is the one last open on it, a rhythm among them', () => {
    expect(exerciseToOpenOn('darbuka', library, 'wahda')).toBe(wahda)
    expect(exerciseToOpenOn('darbuka', library, malfuf.id)).toEqual(malfuf)
  })

  it('is Maqsum the first time, whatever is in the Library', () => {
    expect(exerciseToOpenOn('darbuka', library, null)).toEqual(maqsum)
  })

  it('is the most recently opened darbuka one when the last is gone, or else Maqsum', () => {
    expect(exerciseToOpenOn('darbuka', library, 'deleted')).toBe(ayyoub)
    expect(exerciseToOpenOn('darbuka', kits, 'deleted')).toEqual(maqsum)
  })
})

describe('the instrument launched on', () => {
  it('is the one open last of all, even if its exercise is gone, and the kit on a fresh device', () => {
    const lastOpenedIds = { 'drum-kit': 'triplets', darbuka: 'wahda' }
    expect(instrumentAtLaunch({ lastOpenedId: 'wahda', lastOpenedIds })).toBe('darbuka')
    expect(instrumentAtLaunch({ lastOpenedId: 'triplets', lastOpenedIds })).toBe('drum-kit')
    expect(instrumentAtLaunch({ lastOpenedId: null, lastOpenedIds: { 'drum-kit': null, darbuka: null } })).toBe('drum-kit')
  })
})

describe('the count for each instrument', () => {
  it('names both, with none of either as 0', () => {
    expect(countByInstrument(library)).toEqual({ 'drum-kit': 3, darbuka: 2 })
    expect(countByInstrument([])).toEqual({ 'drum-kit': 0, darbuka: 0 })
  })
})

describe('an unchanged new exercise', () => {
  const untitled = newExercise({ id: 'new', now: 1000 })

  it('is one still at the new-exercise defaults, whenever it was last opened', () => {
    expect(isUnchangedNew(untitled)).toBe(true)
    expect(isUnchangedNew({ ...untitled, lastOpened: 5000 })).toBe(true)
  })

  it('stops being unchanged once a setting changes', () => {
    expect(isUnchangedNew(withBpm(untitled, 81))).toBe(false)
    expect(isUnchangedNew({ ...untitled, sticking: 'alternate' })).toBe(false)
    expect(isUnchangedNew({ ...untitled, leadHand: 'L' })).toBe(false)
    expect(isUnchangedNew({ ...untitled, practice: { ...untitled.practice, swing: 0.58 } })).toBe(false)
  })

  it('stops being unchanged once a note is entered', () => {
    const edited = applyEdit(newEditorState(untitled), { type: 'toggleGridPosition', row: 'snare', bar: 0, beat: 0, position: 0 })
    expect(isUnchangedNew(edited.exercise)).toBe(false)
    const kicked = applyEdit(newEditorState(untitled), { type: 'toggleGridPosition', row: 'kick', bar: 0, beat: 0, position: 0 })
    expect(isUnchangedNew(kicked.exercise)).toBe(false)
  })

  it('is unchanged in a folder too, as New made it beside an exercise in that folder', () => {
    const filed = { ...untitled, name: 'p.38 #1', folderId: 'f1' }
    expect(isUnchangedNew(newExerciseBeside(filed, { id: 'new', now: 1000 }))).toBe(true)
  })

  it('stops being unchanged once it is renamed', () => {
    expect(isUnchangedNew({ ...untitled, name: 'p.37 #4' })).toBe(false)
  })
})

describe('an unchanged new darbuka exercise', () => {
  const made = (timeSignature: DarbukaTimeSignature) => newDarbukaExercise({ id: 'new', now: 1000, timeSignature, folderId: 'f1' })

  it.each(['4/4', '2/4'] as const)('is one silent bar of %s at 90 BPM with a right lead, whenever it was last opened', (timeSignature) => {
    expect(made(timeSignature)).toMatchObject({ name: 'Untitled', instrument: 'darbuka', timeSignature, bars: [{ attacks: [] }], leadHand: 'R', practice: { bpm: 90, loopRange: null } })
    expect(isUnchangedNew({ ...made(timeSignature), lastOpened: 5000 })).toBe(true)
  })

  it('stops being unchanged once a stroke, a bar, a name or a setting changes', () => {
    const untitled = made('4/4')
    expect(isUnchangedNew({ ...untitled, bars: [{ attacks: [{ stroke: 'D', position: 0, length: 1 }] }] })).toBe(false)
    expect(isUnchangedNew({ ...untitled, bars: [{ attacks: [] }, { attacks: [] }] })).toBe(false)
    expect(isUnchangedNew({ ...untitled, name: 'Maqsum' })).toBe(false)
    expect(isUnchangedNew({ ...untitled, leadHand: 'L' })).toBe(false)
    expect(isUnchangedNew(withBpm(untitled, 91))).toBe(false)
    expect(isUnchangedNew(withNormalBpm(untitled, 100))).toBe(false)
    expect(isUnchangedNew(withLoopRange(untitled, { first: 0, last: 0 }))).toBe(false)
  })
})

describe('the leftover examples', () => {
  it('are the kit exercises still just as an example was stored, never a darbuka one', () => {
    const [example] = exampleExercises()
    const leftover = { ...example, id: 'leftover', lastOpened: 5 }
    const darbuka = { ...newDarbukaExercise({ id: 'darbuka', now: 5, timeSignature: '4/4' }), name: example.name }
    expect(leftoverExamples([leftover, darbuka, { ...leftover, id: 'changed', name: 'Mine' }])).toEqual(['leftover'])
  })
})

describe('a new exercise', () => {
  it('goes into the open exercise’s folder', () => {
    const open = { ...newExercise({ id: 'open', now: 1 }), name: 'p.38 #1', folderId: 'f1' }
    expect(newExerciseBeside(open, { id: 'new', now: 2 })).toEqual({ ...newExercise({ id: 'new', now: 2 }), folderId: 'f1' })
  })

  it('goes into no folder beside an exercise in none, or an example', () => {
    expect(newExerciseBeside(newExercise({ id: 'open', now: 1 }), { id: 'new', now: 2 }).folderId).toBeNull()
    expect(newExerciseBeside(exampleExercises()[0], { id: 'new', now: 2 }).folderId).toBeNull()
  })
})

describe('duplicating an exercise', () => {
  const original = {
    ...applyEdit(newEditorState(newExercise({ id: 'orig', now: 100 })), { type: 'toggleGridPosition', row: 'snare', bar: 0, beat: 0, position: 0 }).exercise,
    name: 'p.37 #4',
    sticking: 'alternate' as const,
    practice: { bpm: 132, loopRange: { first: 0, last: 0 }, pattern: 'off' as const, bassDrum: 'feathered' as const, hihatFoot: 'one' as const, swing: 0.58 },
  }
  const copy = duplicateExercise(original, { id: 'copy', now: 900 })

  it('names the copy "<name> (copy)" under a new id, opened now', () => {
    expect(copy.name).toBe('p.37 #4 (copy)')
    expect(copy.id).toBe('copy')
    expect(copy.lastOpened).toBe(900)
  })

  it('keeps the content and practice settings', () => {
    expect(copy.bars).toEqual(original.bars)
    expect(copy.sticking).toBe('alternate')
    expect(copy.practice).toEqual({ bpm: 132, loopRange: { first: 0, last: 0 }, pattern: 'off', bassDrum: 'feathered', hihatFoot: 'one', swing: 0.58 })
  })

  it('starts the copy’s clean runs afresh', () => {
    expect(duplicateExercise({ ...original, cleanRuns: [{ bpm: 120, at: 50 }] }, { id: 'copy', now: 900 })).not.toHaveProperty('cleanRuns')
  })

  it('puts the copy in its original’s folder', () => {
    expect(duplicateExercise({ ...original, folderId: 'f1' }, { id: 'copy', now: 900 }).folderId).toBe('f1')
    expect(copy.folderId).toBeNull()
  })

  it('copies a darbuka exercise with its strokes and settings, its clean runs afresh', () => {
    const maqsum: DarbukaExercise = {
      ...newDarbukaExercise({ id: 'maqsum', now: 100, timeSignature: '2/4', folderId: 'f1' }),
      name: 'Maqsum',
      bars: [{ attacks: [{ stroke: 'K', position: 4, length: 2 }] }],
      leadHand: 'L',
      practice: { bpm: 72, normalBpm: 90, loopRange: { first: 0, last: 0 } },
    }
    const practiced = { ...maqsum, cleanRuns: [{ bpm: 72, at: 50 }] }
    expect(duplicateExercise(practiced, { id: 'copy', now: 900 })).toEqual({ ...maqsum, id: 'copy', name: 'Maqsum (copy)', lastOpened: 900 })
    expect(practiced.cleanRuns).toHaveLength(1)
  })

  it('copies an example to the library, as Copy to Library does', () => {
    const [eighths] = exampleExercises()
    const duplicate = duplicateExercise(eighths, { id: 'mine', now: 900 })
    expect(duplicate).toEqual(copyExample(eighths, { id: 'mine', now: 900, folderId: null }))
    expect(duplicate.name).toBe('syncopated eighths')
    expect(duplicate.folderId).toBeNull()
  })
})

describe('the name filter', () => {
  const list = [{ name: 'Syncopation p.37 #4' }, { name: 'Paradiddles' }, { name: 'p.38 triplets' }]

  it('matches any part of a name, ignoring case', () => {
    expect(filterByName(list, 'P.3')).toEqual([list[0], list[2]])
    expect(filterByName(list, 'DIDDLE')).toEqual([list[1]])
  })

  it('keeps the list order, and keeps everything for an empty filter', () => {
    expect(filterByName(list, '')).toEqual(list)
    expect(filterByName(list, 'zzz')).toEqual([])
  })
})

describe('the library list order during a session', () => {
  const launched: { id: string; lastOpened: number }[] = launchListOrder(kits)

  it('starts as most recently opened first, as of launch', () => {
    expect(launched.map((e) => e.id)).toEqual(['syncopation-p38', 'triplets', 'paradiddles'])
  })

  it('stays put when an exercise is opened or changed', () => {
    const reopened = updatedInPlace(launched, { id: 'paradiddles', lastOpened: 2000 })
    expect(reopened.map((e) => e.id)).toEqual(['syncopation-p38', 'triplets', 'paradiddles'])
    expect(reopened[2].lastOpened).toBe(2000)
  })

  it('puts exercises created this session on top, newest first', () => {
    const withNew = addedOnTop(addedOnTop(launched, { id: 'new-1', lastOpened: 3000 }), { id: 'new-2', lastOpened: 4000 })
    expect(withNew.map((e) => e.id)).toEqual(['new-2', 'new-1', 'syncopation-p38', 'triplets', 'paradiddles'])
    const reopenedFirst = updatedInPlace(withNew, { id: 'new-1', lastOpened: 5000 })
    expect(reopenedFirst.map((e) => e.id)).toEqual(['new-2', 'new-1', 'syncopation-p38', 'triplets', 'paradiddles'])
  })
})

describe('the phone library’s filters', () => {
  const card = (name: string, folderId: string | null, timeSignature: TimeSignature, lastOpened: number) => ({ name, folderId, timeSignature, lastOpened })
  const list = [card('Stick Control 1', 'sc', '4/4', 1), card('Waltz', null, '3/4', 3), card('Stick Control 2', 'sc', '4/4', 2), card('Shuffle', null, '12/8', 4)]
  const all = { name: '', book: 'all', timeSignature: 'all' as const, recent: false }
  const names = (filters: Partial<CardFilters>) => filterCards(list, { ...all, ...filters }).map((e) => e.name)

  it('keep everything, in list order, by default', () => {
    expect(names({})).toEqual(['Stick Control 1', 'Waltz', 'Stick Control 2', 'Shuffle'])
  })

  it('keep a book, or those in none', () => {
    expect(names({ book: 'sc' })).toEqual(['Stick Control 1', 'Stick Control 2'])
    expect(names({ book: 'none' })).toEqual(['Waltz', 'Shuffle'])
  })

  it('keep a time signature, with the name filter too', () => {
    expect(names({ timeSignature: '4/4', name: '2' })).toEqual(['Stick Control 2'])
  })

  it('keep both instruments’ exercises, whichever match', () => {
    const maqsum = { ...newDarbukaExercise({ id: 'm', now: 5, timeSignature: '4/4' }), name: 'Maqsum' }
    const malfuf = { ...newDarbukaExercise({ id: 'n', now: 6, timeSignature: '2/4' }), name: 'Malfuf' }
    const kit = { ...newExercise({ id: 'k', now: 7 }), name: 'Mambo' }
    expect(filterCards([maqsum, malfuf, kit], { ...all, name: 'ma', timeSignature: '4/4', recent: true })).toEqual([kit, maqsum])
  })

  it('put the most recently opened first', () => {
    expect(names({ recent: true })).toEqual(['Shuffle', 'Waltz', 'Stick Control 2', 'Stick Control 1'])
  })
})
