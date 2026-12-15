import { describe, expect, it } from 'vitest'
import type { Dynamic, EditCommand, StaffEvent } from './index'
import {
  ROWS,
  SCHEMA_VERSION,
  TRIPLET_SWING,
  applyEdit,
  barTicks,
  editorBeatViews,
  copyExample,
  exampleAccepts,
  exampleExercises,
  exampleTitle,
  isExample,
  isUnchangedNew,
  itemTicks,
  leftoverExamples,
  meter,
  newEditorState,
  newExercise,
  placeItems,
  staffParts,
  sticking,
  withBpm,
} from './index'

const examples = exampleExercises()

describe('the example exercises', () => {
  it('are seven, named for what they show, in order', () => {
    expect(examples.map((e) => e.name)).toEqual([
      'Example: syncopated eighths',
      'Example: jazz comping',
      'Example: rock beat',
      'Example: triplets',
      'Example: slow blues',
      'Example: afro-cuban 6/8',
      'Example: ghost-note groove',
    ])
  })

  it('are listed by their titles, without the "Example: " prefix', () => {
    expect(examples.map(exampleTitle)).toEqual(['syncopated eighths', 'jazz comping', 'rock beat', 'triplets', 'slow blues', 'afro-cuban 6/8', 'ghost-note groove'])
  })

  it('each have a fixed id that isExample recognises, and come out the same from two calls', () => {
    expect(examples.map((e) => e.id)).toEqual([
      'example:syncopated-eighths',
      'example:jazz-comping',
      'example:rock-beat',
      'example:triplets',
      'example:slow-blues',
      'example:afro-cuban',
      'example:ghost-note-groove',
    ])
    expect(examples.every((e) => isExample(e.id))).toBe(true)
    expect(exampleExercises()).toEqual(examples)
  })

  it('tells a stored exercise from an example by its id', () => {
    expect(isExample(crypto.randomUUID())).toBe(false)
    expect(isExample('example:unknown')).toBe(false)
  })

  it('are valid exercises of this version, never opened', () => {
    for (const exercise of examples) {
      expect(exercise.schemaVersion).toBe(SCHEMA_VERSION)
      expect(exercise.lastOpened).toBe(0)
      expect(isUnchangedNew(exercise)).toBe(false)
    }
  })

  it("fill every bar with their time signature's beats in both rows", () => {
    for (const exercise of examples) {
      const { beats } = meter(exercise.timeSignature)
      for (const bar of exercise.bars) {
        for (const row of ROWS) expect(bar[row].reduce((sum, item) => sum + itemTicks(item), 0)).toBe(barTicks(beats))
      }
    }
  })
})

describe('what each example shows', () => {
  const [eighths, comping, rock, triplets, blues, afroCuban, ghostGroove] = examples

  /** Each event of a part as `start drums`, or `start rest`. */
  const show = (events: readonly StaffEvent[]) =>
    events.map((e) => `${e.start} ${e.kind === 'chord' ? e.notes.map((n) => n.drum).join('+') : e.kind}`)

  it('syncopated eighths: a snare line, straight, with natural sticking from the right hand', () => {
    expect(eighths.practice).toMatchObject({ pattern: 'off', swing: 0.5 })
    expect(sticking(eighths).slice(0, 6).map((n) => n.shown)).toEqual(['R', 'R', 'L', 'R', 'R', 'L'])
  })

  it("jazz comping: swung over the jazz ride, the snare's & of 2 in bar 1 written on the let", () => {
    expect(comping.practice).toMatchObject({ pattern: 'ride', hihatFoot: 'twoAndFour', swing: TRIPLET_SWING })
    expect(comping.sticking).toBe('off')
    const hands = staffParts(comping.bars, 'ride', { swung: true, hihatFoot: 'twoAndFour' })[0].hands
    expect(hands.find((e) => e.start === 20)).toMatchObject({ triplet: true, strikes: [18] })
    expect(show(hands)).toContain('20 ride+snare')
  })

  it('rock beat: kicks on the hi-hat stems in bar 1, and the feet part in bar 2 for the kick off the hi-hat', () => {
    expect(rock.practice).toMatchObject({ pattern: 'hihatEighths', swing: 0.5 })
    const [bar1, bar2] = staffParts(rock.bars, 'hihatEighths')
    expect(show(bar1.hands)).toEqual([
      '0 hihat+bass',
      '6 hihat',
      '12 hihat+snare',
      '18 hihat',
      '24 hihat+bass',
      '30 hihat+bass',
      '36 hihat+snare',
      '42 hihat',
    ])
    expect(bar1.feet).toEqual([])
    expect(show(bar2.feet).filter((e) => e.endsWith('bass'))).toEqual(['0 bass', '21 bass', '30 bass'])
  })

  it('triplets: alternate sticking runs R L through every note, across the bar line', () => {
    expect(triplets.sticking).toBe('alternate')
    const hands = sticking(triplets).map((n) => n.shown)
    expect(hands).toHaveLength(18)
    expect(hands.join('')).toBe('RLRLRLRLRLRLRLRLRL')
  })

  it('slow blues: 12/8 over the Slow blues pattern, the snare on 2 and 4 and the kick on 1 with pickups into 3', () => {
    expect(blues.timeSignature).toBe('12/8')
    expect(blues.practice.pattern).toBe('slowBlues128')
    const grid = (row: 'snare' | 'kick') =>
      editorBeatViews(newEditorState(blues)).map((bar) => bar.map((beat) => beat[row].hits).join(' '))
    expect(grid('snare')).toEqual(['... x.. ... x..'])
    expect(grid('kick')).toEqual(['x.. ..x x.x ...'])
  })

  it('afro-cuban 6/8: over the Bell, the snare on 2, in bar 2 also on the li of 1, and a kick pickup into bar 2', () => {
    expect(afroCuban.timeSignature).toBe('6/8')
    expect(afroCuban.practice.pattern).toBe('bell68')
    const grid = (row: 'snare' | 'kick') =>
      editorBeatViews(newEditorState(afroCuban)).map((bar) => bar.map((beat) => beat[row].hits).join(' '))
    expect(grid('snare')).toEqual(['... x..', '..x x..'])
    expect(grid('kick')).toEqual(['x.. ..x', 'x.. ...'])
  })

  it('ghost-note groove: over the hi-hat eighths, accented backbeats on 2 and 4 with ghosted sixteenths around them', () => {
    expect(ghostGroove.practice).toMatchObject({ pattern: 'hihatEighths', swing: 0.5 })
    expect(ghostGroove.sticking).toBe('off')
    const dynamics = placeItems(ghostGroove.bars, 'snare').flatMap((p) => (p.item.kind === 'note' && !p.continuation ? [p.item.dynamic] : []))
    // The snare row read back into the text form: `>x` an accent, `(x)` a ghost.
    const mark = (dynamic: Dynamic | undefined) => (dynamic === 'accent' ? '>x' : dynamic === 'ghost' ? '(x)' : 'x')
    let next = 0
    const views = editorBeatViews(newEditorState(ghostGroove))
    const snare = views.map((bar) => bar.map((beat) => beat.snare.hits.replace(/x/g, () => mark(dynamics[next++]))).join(' '))
    expect(snare).toEqual(['.... >x..(x) .(x).. >x...', '..(x). >x..(x) .(x).(x) >x.(x).'])
    expect(views.map((bar) => bar.map((beat) => beat.kick.hits).join(' '))).toEqual(['x... .... x.x. ....', 'x..x .... ..x. ....'])
  })
})

describe('the edits an example accepts', () => {
  const accepts = (...commands: EditCommand[]) => commands.map(exampleAccepts)

  it('accepts cursor moves', () => {
    expect(
      accepts(
        { type: 'move', by: 'beat', step: 1 },
        { type: 'moveTo', bar: 1, beat: 2 },
        { type: 'moveRow' },
        { type: 'jump', to: 'end' },
      ),
    ).toEqual([true, true, true, true])
  })

  it('accepts selecting and copying bars', () => {
    expect(accepts({ type: 'selectBars', step: 1 }, { type: 'copyBars' })).toEqual([true, true])
  })

  it('refuses a hit toggle, a hold drag, a grid switch, a rest and a tie', () => {
    expect(
      accepts(
        { type: 'toggleGridPosition', row: 'snare', bar: 0, beat: 0, position: 0 },
        { type: 'setHold', from: { row: 'snare', bar: 0, beat: 0, position: 0 }, to: { row: 'snare', bar: 0, beat: 1, position: 0 } },
        { type: 'setBeatGrid', bar: 0, beat: 0, triplet: true },
        { type: 'rest', stepBack: true },
        { type: 'restBeat', bar: 0, beat: 0 },
        { type: 'tieOverBarline', bar: 1, row: 'snare' },
      ),
    ).toEqual([false, false, false, false, false, false])
  })

  it('refuses adding, deleting, pasting and filling bars', () => {
    expect(
      accepts(
        { type: 'addBar' },
        { type: 'duplicateBar' },
        { type: 'deleteBar' },
        { type: 'pasteBars' },
        { type: 'fillPattern', bar: 0, pattern: ['R', 'L', 'K'], grid: 'sixteenths' },
      ),
    ).toEqual([false, false, false, false, false])
  })

  it('refuses a sticking or lead hand change and sticking overrides', () => {
    expect(
      accepts(
        { type: 'setExerciseSettings', settings: { sticking: 'alternate' } },
        { type: 'setExerciseSettings', settings: { leadHand: 'L' } },
        { type: 'flipOverride', note: { id: '0:0' } },
        { type: 'resetOverrides' },
      ),
    ).toEqual([false, false, false, false])
  })

  it('refuses undo and redo, having no changes of its own', () => {
    expect(accepts({ type: 'undo' }, { type: 'redo' })).toEqual([false, false])
  })
})

describe('copying an example to the library', () => {
  const [eighths] = examples
  const slowed = withBpm(eighths, 60)
  const copy = copyExample(slowed, { id: 'mine', now: 7000, folderId: null })

  it('gives an ordinary exercise under a new id, opened now', () => {
    expect(copy.id).toBe('mine')
    expect(isExample(copy.id)).toBe(false)
    expect(copy.lastOpened).toBe(7000)
  })

  it('drops the "Example: " prefix from the name', () => {
    expect(copy.name).toBe('syncopated eighths')
  })

  it('files it in the folder given', () => {
    expect(copy.folderId).toBeNull()
    expect(copyExample(slowed, { id: 'mine', now: 7000, folderId: 'f1' }).folderId).toBe('f1')
  })

  it('keeps the notes, sticking and the practice settings as they are now', () => {
    expect(copy.bars).toEqual(eighths.bars)
    expect(copy.sticking).toBe('natural')
    expect(copy.leadHand).toBe(eighths.leadHand)
    expect(copy.practice).toEqual({ ...eighths.practice, bpm: 60, normalBpm: eighths.practice.bpm })
  })

  it('leaves the example it was copied from as it was', () => {
    expect(slowed).toEqual({ ...eighths, practice: { ...eighths.practice, bpm: 60, normalBpm: eighths.practice.bpm } })
  })

  it('is not taken for a leftover example', () => {
    expect(leftoverExamples([copyExample(eighths, { id: 'mine', now: 1, folderId: null })])).toEqual([])
  })
})

describe('examples left in the library by an earlier version', () => {
  // As the first-run-examples build stored them: under new ids, opened since.
  const [eighths, comping, rock, triplets] = examples.map((e, i) => ({ ...e, id: `stored-${i}`, lastOpened: 5000 + i }))
  const own = { ...newExercise({ id: 'own', now: 100 }), name: 'p.38 #2' }

  it('are found under any id and any last-opened time', () => {
    expect(leftoverExamples([own, eighths, comping, rock, triplets])).toEqual(['stored-0', 'stored-1', 'stored-2', 'stored-3'])
  })

  it('are not found once a bar, the name or a practice setting changed', () => {
    const edited = applyEdit(newEditorState(eighths), { type: 'toggleGridPosition', row: 'snare', bar: 0, beat: 0, position: 1 }).exercise
    const renamed = { ...comping, name: 'My comping' }
    const slowed = withBpm(rock, 60)
    const leftHanded = { ...triplets, leadHand: 'L' as const }
    expect(leftoverExamples([edited, renamed, slowed, leftHanded])).toEqual([])
  })
})
