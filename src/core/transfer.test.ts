import { describe, expect, it } from 'vitest'
import type { DarbukaExercise, Exercise, Folder, Item, KitExercise, Note, StoredExercise } from './index'
import { SCHEMA_VERSION, exportFile, exportFileName, importConflicts, newDarbukaExercise, newExercise, parseImport, planImport, restItems } from './index'

const note = (duration: Item['duration'], { tied = false } = {}): Note => ({
  kind: 'note',
  duration,
  dotted: false,
  triplet: false,
  tiedToNext: tied,
})
const rest: Item = { kind: 'rest', duration: 'quarter', dotted: false, triplet: false }

/** Two bars with a tie across the bar line and a kick row, practised in a loop with a groove, the hi-hat foot and swing. */
const paradiddles: KitExercise = {
  ...newExercise({ id: 'paradiddles', now: 300 }),
  name: 'Paradiddles',
  bars: [
    {
      snare: [note('quarter'), note('eighth'), note('eighth'), rest, note('quarter', { tied: true })],
      kick: [note('quarter'), rest, rest, rest],
    },
    {
      snare: [note('quarter'), rest, { ...note('sixteenth'), override: 'L' }, note('sixteenth'), note('eighth'), rest],
      kick: restItems(),
    },
  ],
  sticking: 'alternate',
  leadHand: 'L',
  practice: { bpm: 140, loopRange: { first: 1, last: 1 }, pattern: 'ride', bassDrum: 'feathered', hihatFoot: 'quarters', swing: 0.6 },
}
/** Paradiddles as stored before version 4, which had no hi-hat foot setting, and as it reads back: with it off. */
const { hihatFoot: _hihatFoot, ...practiceBefore4 } = paradiddles.practice
const paradiddlesBefore4 = { ...paradiddles, practice: practiceBefore4 }
const paradiddlesFootOff: KitExercise = { ...paradiddles, practice: { ...paradiddles.practice, hihatFoot: 'off' } }
/**
 * Paradiddles footless as a file from before version 8 reads back: Lead hand L, so its override
 * is flipped to be stored as for a right lead and still shows an L (ADR 0018).
 */
const paradiddlesBefore8: KitExercise = {
  ...paradiddlesFootOff,
  bars: paradiddles.bars.map((bar) => ({
    ...bar,
    snare: bar.snare.map((item) => (item.kind === 'note' && item.override === 'L' ? { ...item, override: 'R' } : item)),
  })),
}
const syncopation = { ...newExercise({ id: 'syncopation-p38', now: 900 }), name: 'Syncopation p.38' }

/** The book page folder, and a warm-ups folder none of the exported exercises is in. */
const page38: Folder = { id: 'folder-p38', name: 'Syncopation p.38' }
const warmUps: Folder = { id: 'folder-warm-ups', name: 'Warm-ups' }
const filedSyncopation = { ...syncopation, folderId: page38.id }

describe('the export file', () => {
  it('holds the format marker, the schema version and each exercise as stored', () => {
    expect(exportFile([paradiddles, syncopation], [])).toEqual({
      format: 'drum-app-exercises',
      version: SCHEMA_VERSION,
      folders: [],
      exercises: [paradiddles, syncopation],
    })
  })

  it('lists only the folders the exported exercises are in', () => {
    expect(exportFile([paradiddles, filedSyncopation], [warmUps, page38]).folders).toEqual([page38])
  })
})

describe('the export file name', () => {
  const today = new Date(2026, 9, 7, 23, 30)

  it('is the exercise name for one exercise', () => {
    expect(exportFileName([paradiddles], today)).toBe('Paradiddles.json')
  })

  it('drops characters that are not allowed in file names', () => {
    const named = { ...paradiddles, name: 'Syncopation: p.38 <lines 1/2> "fast"?*|\\' }
    expect(exportFileName([named], today)).toBe('Syncopation p.38 lines 12 fast.json')
  })

  it('falls back to a plain name when nothing of the name is left', () => {
    expect(exportFileName([{ ...paradiddles, name: '???' }], today)).toBe('drum-exercise.json')
  })

  it('is dated with the local date for several exercises', () => {
    expect(exportFileName([paradiddles, syncopation], today)).toBe('drum-exercises-2026-10-07.json')
  })
})

/** The file as the drummer's other computer reads it back. */
const asJson = (file: unknown) => JSON.stringify(file)

describe('parsing an import', () => {
  it('reads back an exported file with its content and practice settings intact', () => {
    expect(parseImport(asJson(exportFile([paradiddles, syncopation], [])))).toEqual({
      ok: true,
      folders: [],
      exercises: [paradiddles, syncopation],
    })
  })

  it('reads back the accents on the snare notes', () => {
    const [bar1, bar2] = paradiddles.bars
    const accented: Exercise = { ...paradiddles, bars: [{ ...bar1, snare: [{ ...note('quarter'), dynamic: 'accent' }, ...bar1.snare.slice(1)] }, bar2] }
    expect(parseImport(asJson(exportFile([accented], [])))).toEqual({ ok: true, folders: [], exercises: [accented] })
  })

  it('reads back the flams and drags on the snare notes', () => {
    const [bar1, bar2] = paradiddles.bars
    const graced: Exercise = {
      ...paradiddles,
      bars: [{ ...bar1, snare: [{ ...note('quarter'), grace: 'flam', dynamic: 'accent' }, { ...note('eighth'), grace: 'drag' }, ...bar1.snare.slice(2)] }, bar2],
    }
    expect(parseImport(asJson(exportFile([graced], [])))).toEqual({ ok: true, folders: [], exercises: [graced] })
  })

  it('reads back the doubles and buzzes on the snare notes', () => {
    const [bar1, bar2] = paradiddles.bars
    const rolled: Exercise = {
      ...paradiddles,
      bars: [{ ...bar1, snare: [{ ...note('quarter'), roll: 'double', dynamic: 'accent' }, { ...note('eighth'), roll: 'buzz' }, ...bar1.snare.slice(2)] }, bar2],
    }
    expect(parseImport(asJson(exportFile([rolled], [])))).toEqual({ ok: true, folders: [], exercises: [rolled] })
  })

  it('is refused by an app from before roll strokes, rather than read without them', () => {
    const file = exportFile([paradiddles], [])
    expect(file.version).toBeGreaterThan(10)
    expect(parseImport(asJson(file), 10)).toEqual({ ok: false, reason: expect.stringMatching(/newer version/) })
  })

  it('reads back the ghost notes on the snare notes', () => {
    const [bar1, bar2] = paradiddles.bars
    const ghosted: Exercise = {
      ...paradiddles,
      bars: [{ ...bar1, snare: [{ ...note('quarter'), dynamic: 'ghost', roll: 'double' }, { ...note('eighth'), dynamic: 'ghost', grace: 'flam' }, ...bar1.snare.slice(2)] }, bar2],
    }
    expect(parseImport(asJson(exportFile([ghosted], [])))).toEqual({ ok: true, folders: [], exercises: [ghosted] })
  })

  it('is refused by an app from before ghost notes, rather than read without them', () => {
    const file = exportFile([paradiddles], [])
    expect(file.version).toBeGreaterThan(11)
    expect(parseImport(asJson(file), 11)).toEqual({ ok: false, reason: expect.stringMatching(/newer version/) })
  })

  it('reads back the clean runs', () => {
    const practised: Exercise = { ...paradiddles, cleanRuns: [{ bpm: 96, at: 1000 }, { bpm: 120, at: 2000 }] }
    expect(parseImport(asJson(exportFile([practised], [])))).toEqual({ ok: true, folders: [], exercises: [practised] })
  })

  it('is refused by an app from before clean runs, rather than read without them', () => {
    const file = exportFile([paradiddles], [])
    expect(file.version).toBeGreaterThan(9)
    expect(parseImport(asJson(file), 9)).toEqual({ ok: false, reason: expect.stringMatching(/newer version/) })
  })

  it('is refused by an app from before grace notes, rather than read without them', () => {
    const file = exportFile([paradiddles], [])
    expect(file.version).toBeGreaterThan(8)
    expect(parseImport(asJson(file), 8)).toEqual({ ok: false, reason: expect.stringMatching(/newer version/) })
  })

  it('is refused by an app from before accents, rather than read without them', () => {
    const file = exportFile([paradiddles], [])
    expect(file.version).toBeGreaterThan(6)
    expect(parseImport(asJson(file), 6)).toEqual({ ok: false, reason: expect.stringMatching(/newer version/) })
  })

  it('reads back the folders the exercises were in', () => {
    expect(parseImport(asJson(exportFile([paradiddles, filedSyncopation], [page38])))).toEqual({
      ok: true,
      folders: [page38],
      exercises: [paradiddles, filedSyncopation],
    })
  })

  it('reads a version 2 export, from before folders, with every exercise in no folder', () => {
    const { folderId: _, ...v2 } = { ...paradiddlesBefore4, schemaVersion: 2 }
    expect(parseImport(asJson({ format: 'drum-app-exercises', version: 2, exercises: [v2] }))).toEqual({
      ok: true,
      folders: [],
      exercises: [paradiddlesBefore8],
    })
  })

  it('puts an exercise in no folder when the file does not list its folder', () => {
    const file = { ...exportFile([filedSyncopation], [page38]), folders: [] }
    expect(parseImport(asJson(file))).toEqual({ ok: true, folders: [], exercises: [syncopation] })
  })

  it.each([
    ['folders that are not a list', { id: 'f', name: 'F' }],
    ['a folder without an id', [{ name: 'F' }]],
    ['a folder without a name', [{ id: 'f', name: 3 }]],
  ])('refuses a file with %s', (_, folders) => {
    const file = { ...exportFile([syncopation], []), folders }
    expect(parseImport(asJson(file))).toEqual({ ok: false, reason: expect.stringMatching(/damaged/) })
  })

  /** Paradiddles as version 1 stored it: one rhythm, its snare row, on one drum, its voice. */
  const { schemaVersion: _, bars, ...settings } = paradiddlesBefore4
  const v1 = (voice: 'snare' | 'bass') => ({ ...settings, voice, bars: bars.map((bar) => ({ items: bar.snare })) })

  it('migrates a snare exercise from before exercises carried a schema version into the snare row', () => {
    expect(parseImport(asJson({ format: 'drum-app-exercises', version: 0, exercises: [v1('snare')] }))).toEqual({
      ok: true,
      folders: [],
      exercises: [{ ...paradiddlesBefore8, bars: paradiddlesBefore8.bars.map((bar) => ({ snare: bar.snare, kick: restItems() })) }],
    })
  })

  it('migrates a version 1 bass drum exercise into the kick row, its overrides dropped', () => {
    const file = { format: 'drum-app-exercises', version: 1, exercises: [{ ...v1('bass'), schemaVersion: 1 }] }
    const kick = [note('quarter'), rest, note('sixteenth'), note('sixteenth'), note('eighth'), rest]
    expect(parseImport(asJson(file))).toEqual({
      ok: true,
      folders: [],
      exercises: [{ ...paradiddlesFootOff, bars: [{ snare: restItems(), kick: bars[0].snare }, { snare: restItems(), kick }] }],
    })
  })

  it('refuses a file from a newer version of the app', () => {
    const newer = { format: 'drum-app-exercises', version: 99, exercises: [{ ...paradiddles, schemaVersion: 99 }] }
    expect(parseImport(asJson(newer))).toEqual({ ok: false, reason: expect.stringMatching(/newer version/) })
  })

  it.each([
    ["text that isn't JSON", 'Paradiddles: RLRR LRLL'],
    ["JSON that isn't an export", asJson({ name: 'Paradiddles', bars: [] })],
    ['an export from another app', asJson({ format: 'other-app', version: 1, exercises: [] })],
    ['a bare list of exercises', asJson([paradiddles])],
    ['null', 'null'],
  ])('refuses %s', (_, json) => {
    expect(parseImport(json)).toEqual({ ok: false, reason: expect.stringMatching(/isn't a Syncopate! export/) })
  })

  /** An export of the good exercise and then a damaged one, which must refuse the whole file. */
  const withDamaged = (damaged: unknown) =>
    asJson({ format: 'drum-app-exercises', version: SCHEMA_VERSION, exercises: [syncopation, damaged] })
  const [bar1, bar2] = paradiddles.bars

  it.each([
    ['an exercise that is not an object', 'Paradiddles'],
    ['an exercise without an id', { ...paradiddles, id: undefined }],
    ['an exercise without a name', { ...paradiddles, name: 7 }],
    ['an exercise without bars', { ...paradiddles, bars: [] }],
    ['a bar that is not four beats long', { ...paradiddles, bars: [{ ...bar1, snare: bar1.snare.slice(1) }, bar2] }],
    ['a kick row that is not four beats long', { ...paradiddles, bars: [bar1, { ...bar2, kick: bar2.kick.slice(1) }] }],
    ['a bar without its kick row', { ...paradiddles, bars: [{ snare: bar1.snare }, bar2] }],
    ['an item of an unknown duration', { ...paradiddles, bars: [{ ...bar1, snare: [{ ...rest, duration: 'half' }] }] }],
    ['a note without its tie flag', { ...paradiddles, bars: [{ ...bar1, kick: [{ ...rest, kind: 'note' }, rest, rest, rest] }] }],
    ['an unknown sticking override', { ...paradiddles, bars: [{ ...bar1, snare: [{ ...note('quarter'), override: 'X' }, rest, rest, rest] }, bar2] }],
    ['an unknown dynamic', { ...paradiddles, bars: [{ ...bar1, snare: [{ ...note('quarter'), dynamic: 'loud' }, rest, rest, rest] }, bar2] }],
    ['an unknown grace', { ...paradiddles, bars: [{ ...bar1, snare: [{ ...note('quarter'), grace: 'ruff' }, rest, rest, rest] }, bar2] }],
    ['an unknown roll stroke', { ...paradiddles, bars: [{ ...bar1, snare: [{ ...note('quarter'), roll: 'triple' }, rest, rest, rest] }, bar2] }],
    ['a double on the kick row', { ...paradiddles, bars: [{ ...bar1, kick: [{ ...note('quarter'), roll: 'double' }, rest, rest, rest] }, bar2] }],
    ['a flam on the kick row', { ...paradiddles, bars: [{ ...bar1, kick: [{ ...note('quarter'), grace: 'flam' }, rest, rest, rest] }, bar2] }],
    ['a ghost on the kick row', { ...paradiddles, bars: [{ ...bar1, kick: [{ ...note('quarter'), dynamic: 'ghost' }, rest, rest, rest] }, bar2] }],
    ['an accent on the kick row', { ...paradiddles, bars: [{ ...bar1, kick: [{ ...note('quarter'), dynamic: 'accent' }, rest, rest, rest] }, bar2] }],
    ['an unknown sticking mode', { ...paradiddles, sticking: 'paradiddle' }],
    ['an unknown lead hand', { ...paradiddles, leadHand: 'both' }],
    ['a BPM out of range', { ...paradiddles, practice: { ...paradiddles.practice, bpm: 900 } }],
    ['a swing out of range', { ...paradiddles, practice: { ...paradiddles.practice, swing: 0.9 } }],
    ['an unknown pattern', { ...paradiddles, practice: { ...paradiddles.practice, pattern: 'polka' } }],
    ['an unknown bass drum setting', { ...paradiddles, practice: { ...paradiddles.practice, bassDrum: 'loud' } }],
    ['an unknown hi-hat foot setting', { ...paradiddles, practice: { ...paradiddles.practice, hihatFoot: 'eighths' } }],
    ['a loop range past the last bar', { ...paradiddles, practice: { ...paradiddles.practice, loopRange: { first: 1, last: 2 } } }],
    ['a loop range ending before it starts', { ...paradiddles, practice: { ...paradiddles.practice, loopRange: { first: 1, last: 0 } } }],
    ['clean runs that are not a list', { ...paradiddles, cleanRuns: { bpm: 96, at: 1000 } }],
    ['a clean run without a BPM', { ...paradiddles, cleanRuns: [{ bpm: 'fast', at: 1000 }] }],
    ['a clean run without a time', { ...paradiddles, cleanRuns: [{ bpm: 96 }] }],
    ['an exercise without a last-opened time', { ...paradiddles, lastOpened: 'yesterday' }],
    ['an exercise in a folder that is not an id', { ...paradiddles, folderId: 7 }],
    ['a second exercise with the same id', syncopation],
  ])('refuses a file with %s', (_, damaged) => {
    expect(parseImport(withDamaged(damaged))).toEqual({ ok: false, reason: expect.stringMatching(/damaged/) })
  })

  it('refuses a file with one exercise from a newer version of the app', () => {
    expect(parseImport(withDamaged({ ...paradiddles, schemaVersion: 99 }))).toEqual({
      ok: false,
      reason: expect.stringMatching(/newer version/),
    })
  })

  it('refuses a file with no exercises in it', () => {
    expect(parseImport(asJson(exportFile([], [])))).toEqual({ ok: false, reason: expect.stringMatching(/no exercises/) })
  })
})

describe('planning an import', () => {
  const triplets = { ...newExercise({ id: 'triplets', now: 500 }), name: 'Triplets' }
  /** The library already holds older copies of paradiddles and syncopation, and a warm-up. */
  const held = (id: string): StoredExercise => ({ id, instrument: 'drum-kit', schemaVersion: SCHEMA_VERSION })
  const existing = ['paradiddles', 'syncopation-p38', 'warm-up'].map(held)
  const incoming = [paradiddles, syncopation, triplets]
  let made = 0
  const newId = () => `new-${++made}`

  it('counts the exercises already in the library, matched by id only', () => {
    expect(importConflicts(incoming, existing)).toEqual({ total: 2, replaceable: 2 })
    expect(importConflicts([{ ...paradiddles, id: 'other' }], existing)).toEqual({ total: 0, replaceable: 0 })
  })

  it('replaces the exercises already in the library with the imported ones', () => {
    expect(planImport(incoming, existing, 'replace', { newId })).toEqual([paradiddles, syncopation, triplets])
  })

  it('keeps both by giving the imported copies new ids and their own names', () => {
    made = 0
    expect(planImport(incoming, existing, 'keepBoth', { newId })).toEqual([
      { ...paradiddles, id: 'new-1', name: 'Paradiddles' },
      { ...syncopation, id: 'new-2', name: 'Syncopation p.38' },
      triplets,
    ])
  })

  it('skips the exercises already in the library and imports the rest', () => {
    expect(planImport(incoming, existing, 'skip', { newId })).toEqual([triplets])
  })

  it('imports everything as it is when nothing conflicts, whatever the choice', () => {
    for (const choice of ['replace', 'keepBoth', 'skip'] as const) {
      expect(planImport(incoming, [held('warm-up')], choice, { newId })).toEqual(incoming)
    }
  })
})

/** Two bars of Maqsum played back from memory: the second silent, practised from the left with a held Ka. */
const heldKa: DarbukaExercise = {
  instrument: 'darbuka',
  id: 'held-ka',
  name: 'Maqsum with a Ka',
  schemaVersion: SCHEMA_VERSION,
  timeSignature: '4/4',
  bars: [
    {
      attacks: [
        { stroke: 'D', position: 0, length: 2 },
        { stroke: 'T', position: 2, length: 2 },
        { stroke: 'K', position: 4, length: 2 },
        { stroke: 'T', position: 7, length: 1 },
      ],
    },
    { attacks: [] },
  ],
  leadHand: 'L',
  practice: { bpm: 72, normalBpm: 90, loopRange: { first: 0, last: 1 } },
  lastOpened: 700,
  folderId: page38.id,
  cleanRuns: [{ bpm: 72, at: 600 }],
}

describe('a file with both instruments', () => {
  it('brings back a darbuka and a kit exercise, and the folder they share, exactly', () => {
    const file = exportFile([heldKa, filedSyncopation], [warmUps, page38])
    expect(Object.keys(file).sort()).toEqual(['exercises', 'folders', 'format', 'version'])
    expect(parseImport(asJson(file))).toEqual({ ok: true, folders: [page38], exercises: [heldKa, filedSyncopation] })
  })

  it('is refused by an app from before the darbuka, rather than read without it', () => {
    expect(parseImport(asJson(exportFile([heldKa], [page38])), 12)).toEqual({ ok: false, reason: expect.stringMatching(/newer version/) })
  })

  it('reads a darbuka exercise in 2/4 whose strokes fill its bar to the barline', () => {
    const full: DarbukaExercise = {
      ...newDarbukaExercise({ id: 'full', now: 5, timeSignature: '2/4' }),
      bars: [{ attacks: [{ stroke: 'D', position: 0, length: 7 }, { stroke: 'K', position: 7, length: 1 }] }],
    }
    expect(parseImport(asJson(exportFile([full], [])))).toEqual({ ok: true, folders: [], exercises: [full] })
  })
})

describe('a damaged exercise in a file with both instruments', () => {
  /** The reason a file is refused whole for its second exercise, its first being a good one. */
  const reason = (exercise: object) => {
    const result = parseImport(asJson({ format: 'drum-app-exercises', version: SCHEMA_VERSION, folders: [page38], exercises: [syncopation, exercise] }))
    return result.ok ? 'imported' : result.reason
  }
  const bar = (...attacks: unknown[]) => ({ ...heldKa, bars: [{ attacks }], practice: { ...heldKa.practice, loopRange: null } })
  const at = (position: unknown, length: unknown = 1, stroke: unknown = 'D') => ({ stroke, position, length })

  it.each([
    ['no instrument on a kit exercise', { ...paradiddles, instrument: undefined }, 'has no instrument'],
    ['no instrument on a darbuka exercise', { ...heldKa, instrument: undefined }, 'has no instrument'],
    ['an instrument the app does not know', { ...heldKa, instrument: 'cajon' }, 'has an unknown instrument'],
    ['a kit exercise tagged as a darbuka one', { ...paradiddles, instrument: 'darbuka' }, 'is a darbuka exercise with drum kit settings'],
    ['a darbuka exercise tagged as a kit one', { ...heldKa, instrument: 'drum-kit' }, "has a bar that isn't 4/4"],
    ['a darbuka exercise with a sticking mode', { ...heldKa, sticking: 'off' }, 'is a darbuka exercise with drum kit settings'],
    ['a darbuka exercise with a swing', { ...heldKa, practice: { ...heldKa.practice, swing: 0.5 } }, 'is a darbuka exercise with drum kit settings'],
    ['a darbuka exercise with a pattern', { ...heldKa, practice: { ...heldKa.practice, pattern: 'off' } }, 'is a darbuka exercise with drum kit settings'],
    ['a darbuka exercise with a bass drum', { ...heldKa, practice: { ...heldKa.practice, bassDrum: 'off' } }, 'is a darbuka exercise with drum kit settings'],
    ['a darbuka exercise with a hi-hat foot', { ...heldKa, practice: { ...heldKa.practice, hihatFoot: 'off' } }, 'is a darbuka exercise with drum kit settings'],
    ['a darbuka bar with a kick row', { ...heldKa, bars: [heldKa.bars[0], { attacks: [], kick: restItems() }] }, 'has a drum kit row in bar 2'],
    ['a darbuka exercise without bars', { ...heldKa, bars: [] }, 'has no bars'],
    ['a darbuka exercise in 3/4', { ...heldKa, timeSignature: '3/4' }, "has a time signature the darbuka doesn't offer"],
    ['a darbuka exercise with no time signature', { ...heldKa, timeSignature: undefined }, "has a time signature the darbuka doesn't offer"],
    ['a bar without its strokes', { ...heldKa, bars: [heldKa.bars[0], {}] }, 'has no list of strokes in bar 2'],
    ['a fixture string for a bar', { ...heldKa, bars: ['D-T-..T-D-..T-..'] }, 'has no list of strokes in bar 1'],
    ['an unknown stroke', bar(at(0), at(1, 1, 'S')), "has a stroke that isn't D, T or K in bar 1"],
    ['a fractional position', bar(at(0.5)), 'has a stroke off the 16 sixteenths in bar 1'],
    ['a position before the bar', bar(at(-1)), 'has a stroke off the 16 sixteenths in bar 1'],
    ['a position past a 4/4 bar', bar(at(16)), 'has a stroke off the 16 sixteenths in bar 1'],
    ['a position past a 2/4 bar', { ...bar(at(8)), timeSignature: '2/4' }, 'has a stroke off the 8 sixteenths in bar 1'],
    ['a stroke with no length', bar({ stroke: 'D', position: 0 }), "has a stroke that doesn't last a whole number of sixteenths in bar 1"],
    ['a zero-length hold', bar(at(0, 0)), "has a stroke that doesn't last a whole number of sixteenths in bar 1"],
    ['a fractional hold', bar(at(0, 1.5)), "has a stroke that doesn't last a whole number of sixteenths in bar 1"],
    ['a hold past a 4/4 barline', bar(at(14, 3)), 'has a stroke held past the barline in bar 1'],
    ['a hold past a 2/4 barline', { ...bar(at(6, 3)), timeSignature: '2/4' }, 'has a stroke held past the barline in bar 1'],
    ['a hold over the next stroke', bar(at(0, 3), at(2)), 'has strokes that overlap in bar 1'],
    ['two strokes at one position', bar(at(4), at(4, 1, 'T')), 'has strokes that overlap in bar 1'],
    ['strokes out of order', bar(at(4), at(0)), 'has strokes out of order in bar 1'],
    ['a loop range past a darbuka exercise’s last bar', { ...heldKa, practice: { ...heldKa.practice, loopRange: { first: 0, last: 2 } } }, 'has a loop range outside its bars'],
    ['a darbuka exercise without its loop range', { ...heldKa, practice: { bpm: 90 } }, 'has a loop range outside its bars'],
    ['a darbuka BPM out of range', { ...heldKa, practice: { ...heldKa.practice, bpm: 900 } }, 'has a BPM out of range'],
    ['a Normal tempo out of range', { ...heldKa, practice: { ...heldKa.practice, normalBpm: 0 } }, 'has a Normal tempo out of range'],
    ['a darbuka exercise without practice settings', { ...heldKa, practice: undefined }, 'has no practice settings'],
    ['an unknown lead hand', { ...heldKa, leadHand: 'both' }, 'has an unknown lead hand'],
    ['a clean run without a time', { ...heldKa, cleanRuns: [{ bpm: 72 }] }, 'has a clean run without its BPM or time'],
    ['the id of the kit exercise before it', { ...heldKa, id: syncopation.id }, 'has the same id as another'],
  ])('refuses the whole file for %s, and says so', (_, exercise, problem) => {
    expect(reason(exercise)).toContain('This file is damaged: exercise 2')
    expect(reason(exercise)).toContain(problem)
  })

  it('refuses the whole file for a darbuka exercise from a newer version', () => {
    expect(reason({ ...heldKa, schemaVersion: SCHEMA_VERSION + 1 })).toMatch(/newer version/)
  })

  it('takes the exercise these are damaged from', () => {
    expect(reason(heldKa)).toBe('imported')
    expect(reason(bar(at(0), at(1, 15)))).toBe('imported')
    expect(reason(bar())).toBe('imported')
  })
})

describe('planning an import over both instruments', () => {
  const kit = { ...syncopation, id: 'kit' }
  const darbuka = { ...heldKa, id: 'darbuka' }
  const overOther = { ...heldKa, id: 'over-other', name: 'Over a kit exercise' }
  const overNewer = { ...syncopation, id: 'over-newer', name: 'Over a newer one' }
  const fresh = { ...heldKa, id: 'fresh' }
  const incoming: Exercise[] = [kit, darbuka, overOther, overNewer, fresh]
  /** Every stored row, the newer one the Library hides included. */
  const stored: StoredExercise[] = [
    { id: 'kit', instrument: 'drum-kit', schemaVersion: SCHEMA_VERSION },
    { id: 'darbuka', instrument: 'darbuka', schemaVersion: SCHEMA_VERSION },
    { id: 'over-other', instrument: 'drum-kit', schemaVersion: SCHEMA_VERSION },
    { id: 'over-newer', instrument: 'drum-kit', schemaVersion: SCHEMA_VERSION + 1 },
  ]
  const plan = (choice: 'replace' | 'keepBoth' | 'skip', rows = stored) => {
    let made = 0
    return planImport(incoming, rows, choice, { newId: () => `new-${++made}` })
  }

  it('counts the conflicts, and those Replace can replace', () => {
    expect(importConflicts(incoming, stored)).toEqual({ total: 4, replaceable: 2 })
  })

  it('counts none to replace when every conflict is with the other instrument or a newer version', () => {
    expect(importConflicts([overOther, overNewer, fresh], stored)).toEqual({ total: 2, replaceable: 0 })
  })

  it('replaces the same instrument and keeps the rest as copies with Replace, never writing over them', () => {
    expect(plan('replace')).toEqual([kit, darbuka, { ...overOther, id: 'new-1' }, { ...overNewer, id: 'new-2' }, fresh])
  })

  it('keeps every conflict as a copy with Keep both, and drops them with Skip', () => {
    expect(plan('keepBoth').map((e) => e.id)).toEqual(['new-1', 'new-2', 'new-3', 'new-4', 'fresh'])
    expect(plan('skip')).toEqual([fresh])
  })

  it('does not replace a newer exercise of an instrument this version does not know', () => {
    const unknown = [{ id: 'kit', instrument: 'cajon', schemaVersion: SCHEMA_VERSION + 1 }]
    expect(planImport([kit], unknown, 'replace', { newId: () => 'copy' })).toEqual([{ ...kit, id: 'copy' }])
  })

  it('does not replace an exercise the Library holds once a newer version of it is stored', () => {
    const both = [{ id: 'kit', instrument: 'drum-kit', schemaVersion: SCHEMA_VERSION + 1 }, kit]
    for (const rows of [both, [...both].reverse()]) {
      expect(importConflicts([kit], rows)).toEqual({ total: 1, replaceable: 0 })
      expect(planImport([kit], rows, 'replace', { newId: () => 'copy' })).toEqual([{ ...kit, id: 'copy' }])
    }
  })
})
