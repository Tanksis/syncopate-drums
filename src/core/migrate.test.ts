import { describe, expect, it } from 'vitest'
import type { Item, KitExercise, Note } from './index'
import { EXPORT_FORMAT, SCHEMA_VERSION, isKitExercise, migrateExercise, newDarbukaExercise, newExercise, parseImport, restItems, setBeat, sticking } from './index'

const note = (duration: Item['duration'], extra: Partial<Note> = {}): Note => ({
  kind: 'note',
  duration,
  dotted: false,
  triplet: false,
  tiedToNext: false,
  ...extra,
})
const rest: Item = { kind: 'rest', duration: 'quarter', dotted: false, triplet: false }

/** A version-1 exercise: one rhythm on one drum, its voice. */
function v1(voice: 'snare' | 'bass', items: Item[][]) {
  const { bars: _, ...current } = newExercise({ id: 'e1', now: 5 })
  return { ...current, schemaVersion: 1, voice, bars: items.map((i) => ({ items: i })) }
}

/** The migrated exercise as the kit's, which everything from before version 13 is. */
function migrateKit(stored: object): KitExercise {
  const exercise = migrateExercise(stored)
  if (!isKitExercise(exercise)) throw new Error('Not a drum kit exercise')
  return exercise
}

const line: Item[] = [note('quarter', { override: 'L' }), note('eighth'), note('eighth', { tiedToNext: true }), note('quarter')]

describe('the migration chain', () => {
  it('brings an exercise stored before schema versions existed up to the current shape', () => {
    const { schemaVersion: _, ...v0 } = v1('snare', [line])
    const { voice: __, ...expected } = { ...v0, schemaVersion: SCHEMA_VERSION, bars: [{ snare: line, kick: restItems() }] }
    expect(migrateExercise(v0)).toEqual(expected)
  })

  it('gives an exercise stored at version 3 the hi-hat foot off', () => {
    const { hihatFoot: _, ...practice } = newExercise({ id: 'e1', now: 5 }).practice
    const v3 = { ...newExercise({ id: 'e1', now: 5 }), schemaVersion: 3, practice }
    expect(migrateKit(v3).practice.hihatFoot).toBe('off')
    expect(migrateExercise(v3).schemaVersion).toBe(SCHEMA_VERSION)
  })

  it('leaves a current exercise as it is', () => {
    const current = newExercise({ id: 'e1', now: 5 })
    expect(migrateExercise(current)).toEqual(current)
  })

  it('refuses an exercise from a newer version of the app', () => {
    const newer = { ...newExercise({ id: 'e1', now: 5 }), schemaVersion: 99 }
    expect(() => migrateExercise(newer)).toThrow(/newer version/)
  })
})

describe('version 1 to 2: the snare row and the kick row (ADR 0005)', () => {
  it('puts a snare exercise in the snare row, over a resting kick row, with its overrides', () => {
    const migrated = migrateExercise(v1('snare', [line, [rest, rest, rest, rest]]))
    expect(migrated.bars).toEqual([
      { snare: line, kick: restItems() },
      { snare: [rest, rest, rest, rest], kick: restItems() },
    ])
    expect(migrated).not.toHaveProperty('voice')
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION)
  })

  it('puts a bass drum exercise in the kick row, its overrides dropped, under a resting snare row', () => {
    const migrated = migrateExercise(v1('bass', [line]))
    const [first, ...others] = line
    expect(migrated.bars).toEqual([{ snare: restItems(), kick: [note('quarter'), ...others] }])
    expect(first).toHaveProperty('override')
    expect(migrated).not.toHaveProperty('voice')
  })
})

describe('version 5 to 6: groove presets become patterns and feet', () => {
  /** An exercise as stored at version 5, with a groove preset and a hi-hat foot setting. */
  const v5 = (groove: string, hihatFoot = 'off') => {
    const { pattern: _, bassDrum: __, ...practice } = newExercise({ id: 'e1', now: 5 }).practice
    return { ...newExercise({ id: 'e1', now: 5 }), schemaVersion: 5, practice: { ...practice, groove, hihatFoot } }
  }
  const feet = (stored: object) => {
    const { pattern, bassDrum, hihatFoot } = migrateKit(stored).practice
    return { pattern, bassDrum, hihatFoot }
  }

  it('turns the jazz ride into Ride with the hi-hat foot on 2 & 4, so it sounds as it did', () => {
    expect(feet(v5('jazz'))).toEqual({ pattern: 'ride', bassDrum: 'off', hihatFoot: 'twoAndFour' })
    expect(migrateExercise(v5('jazz')).practice).not.toHaveProperty('groove')
  })

  it('turns the feathered jazz ride into Ride with the bass drum feathered', () => {
    expect(feet(v5('jazzFeathered'))).toEqual({ pattern: 'ride', bassDrum: 'feathered', hihatFoot: 'twoAndFour' })
  })

  it("keeps a hi-hat foot setting, which already played in place of the ride's own", () => {
    expect(feet(v5('jazz', 'quarters'))).toEqual({ pattern: 'ride', bassDrum: 'off', hihatFoot: 'quarters' })
  })

  it('keeps hi-hat eighths and no groove as they were, with the bass drum off', () => {
    expect(feet(v5('hihatEighths', 'one'))).toEqual({ pattern: 'hihatEighths', bassDrum: 'off', hihatFoot: 'one' })
    expect(feet(v5('off'))).toEqual({ pattern: 'off', bassDrum: 'off', hihatFoot: 'off' })
  })

  it('leaves the hi-hat foot off under a jazz ride in 3/4, which offers no 2 & 4', () => {
    expect(feet({ ...v5('jazz'), timeSignature: '3/4' }).hihatFoot).toBe('off')
  })

  it('imports a version 5 file with a feathered jazz ride as Ride with its feet', () => {
    const exercises = [v5('jazzFeathered')]
    const parsed = parseImport(JSON.stringify({ format: EXPORT_FORMAT, version: 5, exercises }))
    expect(parsed.ok && parsed.exercises[0].practice).toMatchObject({ pattern: 'ride', bassDrum: 'feathered', hihatFoot: 'twoAndFour' })
  })

  it('leaves an unknown groove for import to refuse', () => {
    expect(feet(v5('polka')).pattern).toBe('polka')
  })
})

describe('version 2 to 3: folders', () => {
  it('puts a version-2 exercise in no folder', () => {
    const { folderId: _, ...v2 } = { ...newExercise({ id: 'e1', now: 5 }), schemaVersion: 2 }
    const migrated = migrateExercise(v2)
    expect(migrated.folderId).toBeNull()
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION)
  })
})

describe('version 7 to 8: overrides stored as for a right lead (ADR 0018)', () => {
  /** A version-7 exercise: `xxxx` under natural sticking, its second note's override the hand itself. */
  const v7 = (leadHand: 'R' | 'L', override: 'R' | 'L') => {
    const ex = newExercise({ id: 'e1', now: 5 })
    const bars = setBeat(ex.bars, 'snare', 0, 0, 'xxxx')
    const snare = bars[0].snare.map((item, i) => (i === 1 && item.kind === 'note' ? { ...item, override } : item))
    return { ...ex, sticking: 'natural' as const, leadHand, bars: [{ ...bars[0], snare }, ...bars.slice(1)], schemaVersion: 7 }
  }
  const shown = (ex: Parameters<typeof sticking>[0]) => sticking(ex).map((n) => n.shown).join('')
  const stored = (ex: Parameters<typeof sticking>[0]) => ex.bars[0].snare.flatMap((item) => (item.kind === 'note' ? [item.override ?? '-'] : [])).join('')

  it('flips each override of a Lead hand L exercise, so it shows the hands it did: L R L R with an L on the second', () => {
    const migrated = migrateKit(v7('L', 'L'))
    expect(stored(migrated)).toBe('-R--')
    expect(shown(migrated)).toBe('LLLR')
  })

  it('leaves a Lead hand R exercise as it was', () => {
    const migrated = migrateKit(v7('R', 'R'))
    expect(stored(migrated)).toBe('-R--')
    expect(shown(migrated)).toBe('RRRL')
  })

  it('migrates an imported version 7 file the same way', () => {
    const file = { format: EXPORT_FORMAT, version: 7, exercises: [v7('L', 'L')] }
    const result = parseImport(JSON.stringify(file))
    expect(result.ok && result.exercises.filter(isKitExercise).map((ex) => [stored(ex), shown(ex)])).toEqual([['-R--', 'LLLR']])
  })
})

describe('version 12 to 13: the instrument', () => {
  /** An exercise as version 12 stored it, with every kind of mark, an override, swing, a groove, feet and clean runs. */
  const v12 = {
    id: 'v12',
    name: 'Everything at once',
    schemaVersion: 12,
    bars: [
      {
        snare: [
          note('quarter', { dynamic: 'accent', grace: 'flam', override: 'L' }),
          note('eighth', { dynamic: 'ghost', roll: 'double' }),
          note('eighth', { grace: 'drag', roll: 'buzz' }),
          rest,
          note('quarter', { tiedToNext: true }),
        ],
        kick: [note('quarter'), rest, rest, rest],
      },
      { snare: [note('quarter'), rest, rest, rest], kick: restItems() },
    ],
    timeSignature: '4/4',
    sticking: 'natural',
    leadHand: 'L',
    practice: { bpm: 132, normalBpm: 120, loopRange: { first: 1, last: 1 }, pattern: 'ride', bassDrum: 'feathered', hihatFoot: 'twoAndFour', swing: 0.6 },
    lastOpened: 900,
    folderId: 'f1',
    cleanRuns: [{ bpm: 120, at: 800 }],
  }

  it('makes an exercise the drum kit’s and changes nothing else', () => {
    expect(migrateExercise(v12)).toEqual({ ...v12, instrument: 'drum-kit', schemaVersion: 13 })
  })

  it('does the same on import, its file being from before the instrument', () => {
    const folders = [{ id: 'f1', name: 'Page 1' }]
    const parsed = parseImport(JSON.stringify({ format: EXPORT_FORMAT, version: 12, folders, exercises: [v12] }))
    expect(parsed).toEqual({ ok: true, folders, exercises: [{ ...v12, instrument: 'drum-kit', schemaVersion: 13 }] })
  })

  it('makes a bass-only exercise from version 1 the drum kit’s, its line in the kick row', () => {
    const bass = { id: 'bass', name: 'Feet', voice: 'bass', bars: [{ items: [note('quarter'), rest, rest, rest] }], sticking: 'off', leadHand: 'R', practice: { bpm: 80, loopRange: null, groove: 'off', swing: 0.5 }, lastOpened: 5 }
    const { voice: _, ...kept } = bass
    const migrated = {
      ...kept,
      instrument: 'drum-kit',
      schemaVersion: 13,
      bars: [{ snare: restItems(), kick: [note('quarter'), rest, rest, rest] }],
      timeSignature: '4/4',
      practice: { bpm: 80, loopRange: null, pattern: 'off', bassDrum: 'off', hihatFoot: 'off', swing: 0.5 },
      folderId: null,
    }
    expect(migrateExercise({ ...bass, schemaVersion: 1 })).toEqual(migrated)
    const parsed = parseImport(JSON.stringify({ format: EXPORT_FORMAT, version: 1, exercises: [bass] }))
    expect(parsed).toEqual({ ok: true, folders: [], exercises: [migrated] })
  })

  it('leaves a darbuka exercise as it is', () => {
    const darbuka = newDarbukaExercise({ id: 'd1', now: 5, timeSignature: '2/4' })
    expect(migrateExercise(darbuka)).toEqual(darbuka)
  })
})
