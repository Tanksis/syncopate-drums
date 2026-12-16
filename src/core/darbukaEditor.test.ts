import { describe, expect, it } from 'vitest'
import type { DarbukaCommand, DarbukaEditorState, DarbukaExercise, DarbukaTimeSignature, EditCommand, KeyPress, StrokeChoice } from './index'
import {
  DEFAULT_DEVICE_SETTINGS,
  TICKS_PER_SIXTEENTH,
  applyDarbukaEdit,
  builtInAccepts,
  commandForKey,
  darbukaBarLength,
  darbukaKeyCommand,
  darbukaParts,
  darbukaSteps,
  exportFile,
  isDarbukaCommand,
  isStepCommand,
  loopAt,
  newDarbukaExercise,
  newEditorState,
  parseImport,
  schedule,
  stepLabel,
  withLoopRange,
} from './index'
import { rhythmBar } from './rhythms'

/** An exercise from bars in the rhythms' text form: `D-T.`. */
const exercise = (timeSignature: DarbukaTimeSignature, ...bars: string[]): DarbukaExercise => ({
  ...newDarbukaExercise({ id: 'mine', now: 1, timeSignature }),
  bars: bars.map((bar) => rhythmBar(bar, timeSignature)),
})

const after = (state: DarbukaEditorState, ...commands: DarbukaCommand[]) => commands.reduce(applyDarbukaEdit, state)

/** A state's bars, back in the text form. */
const written = ({ exercise: { bars, timeSignature } }: DarbukaEditorState) =>
  bars.map(({ attacks }) => {
    const line = Array.from({ length: darbukaBarLength(timeSignature) }, () => '.')
    for (const { stroke, position, length } of attacks) line.splice(position, length, stroke, ...Array.from({ length: length - 1 }, () => '-'))
    return line.join('')
  })

/** Where each stroke is struck, as `bar:tick`: on the score, and in what's played. */
const printed = ({ exercise }: DarbukaEditorState) =>
  darbukaParts(exercise).flatMap(({ hands }, bar) => hands.flatMap((e) => (e.kind === 'chord' && !e.notes[0].tied ? [`${bar}:${e.start} ${e.notes[0].stroke}`] : [])))
const SOUND: Record<string, string> = { dum: 'D', tek: 'T', ka: 'K' }
const played = ({ exercise }: DarbukaEditorState) => {
  const pass = (exercise.bars.length * (darbukaBarLength(exercise.timeSignature) / 4) * 60) / exercise.practice.bpm
  const { events } = schedule(exercise, exercise.practice, { ...DEFAULT_DEVICE_SETTINGS, countIn: false }, 'start', pass - 0.001)
  return events.filter((e) => e.kind === 'exercise').map((e) => `${e.position.bar}:${e.position.tick} ${SOUND[e.instrument]}`)
}

describe('a Dum held over four positions with a Ka put inside it', () => {
  const held = after(
    newEditorState(newDarbukaExercise({ id: 'mine', now: 1, timeSignature: '4/4' })),
    { type: 'chooseStroke', choice: 'D' },
    { type: 'tapStep', bar: 0, position: 0 },
    { type: 'holdThrough', bar: 0, position: 0, through: 3 },
  )
  const split = after(held, { type: 'chooseStroke', choice: 'K' }, { type: 'tapStep', bar: 0, position: 2 })

  it('splits into D on 1–2 and K on 3–4, and undo and redo go back and forth', () => {
    expect(written(held)).toEqual(['D---............'])
    expect(written(split)).toEqual(['D-K-............'])
    const undone = after(split, { type: 'undo' })
    expect(written(undone)).toEqual(['D---............'])
    expect(written(after(undone, { type: 'redo' }))).toEqual(['D-K-............'])
  })

  it('is printed and played alike', () => {
    expect(printed(split)).toEqual([`0:0 D`, `0:${2 * TICKS_PER_SIXTEENTH} K`])
    expect(played(split)).toEqual(printed(split))
  })
})

/** A 2/4 bar with a step tapped, the stroke chosen first. */
const tap = (bar: string, choice: StrokeChoice, position: number) =>
  written(after(newEditorState(exercise('2/4', bar)), { type: 'chooseStroke', choice }, { type: 'tapStep', bar: 0, position }))[0]

describe('tapping a step', () => {
  it.each<[string, string, StrokeChoice, number, string]>([
    ['an empty step takes a stroke for one step', 'D.......', 'T', 4, 'D...T...'],
    ['an empty step right before a stroke', 'D..T....', 'K', 2, 'D.KT....'],
    ['the same stroke on its attack clears it and its hold', 'D---T...', 'D', 0, '....T...'],
    ['another stroke replaces it and keeps its length', 'D---T...', 'K', 0, 'K---T...'],
    ['inside a hold, a stroke splits it and takes the rest', 'D----...', 'T', 2, 'D-T--...'],
    ['the same stroke inside its own hold splits it too', 'D---....', 'D', 3, 'D--D....'],
    ['Hold on the step after a stroke holds it', 'D.......', 'hold', 1, 'D-......'],
    ['Hold on the step after a hold holds on', 'D-......', 'hold', 2, 'D--.....'],
    ['Hold over a beat', '...T....', 'hold', 4, '...T-...'],
    ['Hold on the last step', '......T.', 'hold', 7, '......T-'],
    ['Hold on a held step ends the hold just before it', 'D----...', 'hold', 2, 'D-......'],
    ['Hold on an attack changes nothing', 'D-T.....', 'hold', 2, 'D-T.....'],
    ['Hold after a rest changes nothing', 'D.......', 'hold', 2, 'D.......'],
    ['Hold first changes nothing', '........', 'hold', 0, '........'],
  ])('%s', (_, before, choice, position, expected) => {
    expect(tap(before, choice, position)).toBe(expected)
  })

  it('puts a Ka on beat 2 of Maqsum and holds it, and the Tek on the & stays', () => {
    const state = after(
      newEditorState(exercise('4/4', 'D-T-..T-D-..T-..')),
      { type: 'chooseStroke', choice: 'K' },
      { type: 'tapStep', bar: 0, position: 4 },
      { type: 'chooseStroke', choice: 'hold' },
      { type: 'tapStep', bar: 0, position: 5 },
    )
    expect(written(state)).toEqual(['D-T-K-T-D-..T-..'])
    expect(printed(state)).toEqual(['0:0 D', '0:6 T', '0:12 K', '0:18 T', '0:24 D', '0:36 T'])
    expect(played(state)).toEqual(printed(state))
  })

  it('moves the cursor there, whatever it changes, and is one undo step only if it changes something', () => {
    const state = after(newEditorState(exercise('2/4', 'D.......', '........')), { type: 'chooseStroke', choice: 'hold' }, { type: 'tapStep', bar: 1, position: 3 })
    expect(state.cursor).toEqual({ bar: 1, position: 3 })
    expect(state.history.undo).toEqual([])
  })

  it('does nothing off the grid', () => {
    const state = newEditorState(exercise('2/4', 'D.......'))
    for (const step of [{ bar: 0, position: 8 }, { bar: 0, position: -1 }, { bar: 0, position: 1.5 }, { bar: 1, position: 0 }, { bar: -1, position: 0 }]) {
      expect(after(state, { type: 'tapStep', ...step })).toEqual(state)
      expect(after(state, { type: 'holdThrough', ...step, through: 3 })).toEqual(state)
    }
  })
})

describe('dragging a hold', () => {
  const drag = (bar: string, position: number, through: number) => after(newEditorState(exercise('2/4', bar)), { type: 'holdThrough', bar: 0, position, through })

  it.each([
    ['over a beat', 'D.......', 0, 5, 'D-----..'],
    ['up to the next stroke', 'D...T...', 0, 6, 'D---T...'],
    ['up to the barline', '.....K..', 5, 20, '.....K--'],
    ['from a held step', 'D---....', 2, 5, 'D-----..'],
    ['back to a shorter hold', 'D-----..', 5, 1, 'D-......'],
    ['back past the stroke, to one step', '..T--...', 3, 0, '..T.....'],
  ])('goes %s', (_, before, position, through, expected) => {
    expect(written(drag(before, position, through))).toEqual([expected])
  })

  it('is one undo step, and leaves a rest or a hold of the same length as they were', () => {
    expect(drag('D.......', 0, 3).history.undo).toHaveLength(1)
    expect(drag('D---....', 0, 3).history.undo).toHaveLength(0)
    expect(drag('D.......', 4, 6).exercise).toEqual(exercise('2/4', 'D.......'))
  })

  it('puts the cursor where the stroke is struck', () => {
    expect(drag('..T--...', 4, 6).cursor).toEqual({ bar: 0, position: 2 })
  })
})

describe('clearing', () => {
  it('takes the stroke at the cursor and its hold, from a held step too, and leaves a rest', () => {
    const at = (position: number) => after({ ...newEditorState(exercise('2/4', '.T---.D.')), cursor: { bar: 0, position } }, { type: 'clearStep' })
    expect([1, 3, 5].map((position) => written(at(position))[0])).toEqual(['......D.', '......D.', '.T---.D.'])
    expect(at(5).history.undo).toEqual([])
  })

  it('empties the cursor’s bar alone', () => {
    const state = after({ ...newEditorState(exercise('2/4', 'D.......', 'T..K....')), cursor: { bar: 1, position: 0 } }, { type: 'clearBar' })
    expect(written(state)).toEqual(['D.......', '........'])
    expect(after(state, { type: 'clearBar' }).history.undo).toHaveLength(1)
    expect(written(after(state, { type: 'undo' }))).toEqual(['D.......', 'T..K....'])
  })
})

describe('several bars', () => {
  const [A, B, C, S] = ['D.......', 'T-......', 'K--.....', '........']
  const three = () => newEditorState(exercise('2/4', A, B, C))
  const at = (bar: number, position = 0, state = three()) => ({ ...state, cursor: { bar, position } })
  const looped = (bar: number, state: DarbukaEditorState) => ({ ...state, exercise: loopAt(state.exercise, bar) })
  const loop = (state: DarbukaEditorState) => state.exercise.practice.loopRange

  it('adds a silent one after the cursor’s and goes to it', () => {
    const state = after(at(0, 5), { type: 'addBar' })
    expect(written(state)).toEqual([A, S, B, C])
    expect(state.cursor).toEqual({ bar: 1, position: 0 })
  })

  it('duplicates, and copies and pastes over, growing if it has to', () => {
    expect(written(after(at(1), { type: 'duplicateBar' }))).toEqual([A, B, B, C])
    const copied = after(at(0), { type: 'selectBars', step: 1 }, { type: 'copyBars' })
    expect(copied.selection).toEqual({ first: 0, last: 1 })
    const pasted = after(at(2, 3, copied), { type: 'pasteBars' })
    expect(written(pasted)).toEqual([A, B, A, B])
    expect(pasted.cursor).toEqual({ bar: 2, position: 0 })
    expect(written(after(pasted, { type: 'undo' }))).toEqual([A, B, C])
  })

  it('pastes nothing with nothing copied, or copied in another time signature', () => {
    expect(after(at(1), { type: 'pasteBars' }).exercise).toEqual(three().exercise)
    const { clipboard } = after(newEditorState(exercise('4/4', 'D...............')), { type: 'copyBars' })
    expect(after({ ...at(1), clipboard }, { type: 'pasteBars' }).exercise).toEqual(three().exercise)
  })

  it('deletes the cursor’s, the selected or the given one, and the last leaves a silent bar', () => {
    expect(written(after(at(1), { type: 'deleteBar' }))).toEqual([A, C])
    expect(written(after(at(1), { type: 'deleteBar', bar: 0 }))).toEqual([B, C])
    const all = after(at(0), { type: 'selectBars', step: 1 }, { type: 'selectBars', step: 1 }, { type: 'deleteBar' })
    expect(written(all)).toEqual([S])
    expect(all.cursor.bar).toBe(0)
    expect(after(all, { type: 'deleteBar' }).history.undo).toHaveLength(1)
  })

  it('moves the loop with its bars, and back with undo', () => {
    const state = looped(1, at(0))
    const added = after(state, { type: 'addBar' })
    expect(loop(added)).toEqual({ first: 2, last: 2 })
    expect(loop(after(added, { type: 'undo' }))).toEqual({ first: 1, last: 1 })
    const deleted = after({ ...state, cursor: { bar: 1, position: 0 } }, { type: 'deleteBar' })
    expect(loop(deleted)).toBeNull()
    expect(loop(after(deleted, { type: 'undo' }))).toEqual({ first: 1, last: 1 })
  })

  it('keeps a loop set since, when an undo leaves the bars as many as they were', () => {
    const edited = after(at(0), { type: 'chooseStroke', choice: 'T' }, { type: 'tapStep', bar: 0, position: 4 })
    expect(loop(after(looped(2, edited), { type: 'undo' }))).toEqual({ first: 2, last: 2 })
  })

  it('moves by steps across them and by bars, stopping at the ends', () => {
    const cursor = (from: DarbukaEditorState, ...commands: DarbukaCommand[]) => after(from, ...commands).cursor
    expect(cursor(at(0, 7), { type: 'moveStep', by: 1 })).toEqual({ bar: 1, position: 0 })
    expect(cursor(at(1, 0), { type: 'moveStep', by: -1 })).toEqual({ bar: 0, position: 7 })
    expect(cursor(at(0, 0), { type: 'moveStep', by: -1 })).toEqual({ bar: 0, position: 0 })
    expect(cursor(at(2, 7), { type: 'moveStep', by: 1 })).toEqual({ bar: 2, position: 7 })
    expect(cursor(at(1, 5), { type: 'move', by: 'bar', step: 1 }, { type: 'move', by: 'bar', step: 1 })).toEqual({ bar: 2, position: 5 })
    expect(cursor(at(1, 5), { type: 'jump', to: 'end' })).toEqual({ bar: 2, position: 7 })
    expect(cursor(at(1, 5), { type: 'jump', to: 'start' })).toEqual({ bar: 0, position: 0 })
    expect(cursor(at(0), { type: 'moveTo', bar: 1, beat: 1 })).toEqual({ bar: 1, position: 4 })
    expect(cursor(at(0), { type: 'moveTo', bar: 9, beat: 9 })).toEqual({ bar: 2, position: 4 })
  })
})

describe('the undo history', () => {
  it('takes the lead hand back and forth, with the cursor, but no stroke chosen or step moved to', () => {
    const state = after(
      newEditorState(exercise('2/4', 'D.......')),
      { type: 'moveStep', by: 1 },
      { type: 'setExerciseSettings', settings: { leadHand: 'L' } },
      { type: 'moveStep', by: 1 },
      { type: 'chooseStroke', choice: 'K' },
    )
    expect(state.history.undo).toHaveLength(1)
    const undone = after(state, { type: 'undo' })
    expect(undone).toMatchObject({ exercise: { leadHand: 'R' }, cursor: { bar: 0, position: 1 }, choice: 'K' })
    expect(after(undone, { type: 'redo' })).toMatchObject({ exercise: { leadHand: 'L' }, cursor: { bar: 0, position: 2 } })
    expect(after(undone, { type: 'setExerciseSettings', settings: { sticking: 'natural' } }).exercise).toEqual(undone.exercise)
  })
})

describe('any run of commands', () => {
  /** A small seeded generator, so a failure comes up again. */
  const random = (seed: number) => () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 2 ** 32
  }

  it.each(Array.from({ length: 60 }, (_, seed) => seed))('leaves every bar and the loop valid, and undoes to the start (%i)', (seed) => {
    const next = random(seed)
    const whole = (below: number) => Math.floor(next() * below)
    const timeSignature = seed % 2 ? '2/4' : '4/4'
    const steps = darbukaBarLength(timeSignature)
    const start = newEditorState(newDarbukaExercise({ id: 'mine', now: 1, timeSignature }))
    const valid = ({ exercise }: DarbukaEditorState) => expect(parseImport(JSON.stringify(exportFile([exercise], [])))).toEqual({ ok: true, exercises: [exercise], folders: [] })
    const choices: readonly StrokeChoice[] = ['D', 'T', 'K', 'hold']
    const commands = (bars: number): DarbukaCommand[] => [
      { type: 'chooseStroke', choice: choices[whole(4)] },
      ...Array.from({ length: 4 }, () => ({ type: 'tapStep', bar: whole(bars), position: whole(steps + 1) }) as const),
      ...Array.from({ length: 3 }, () => ({ type: 'holdThrough', bar: whole(bars), position: whole(steps), through: whole(steps + 6) - 3 }) as const),
      { type: 'clearStep' },
      { type: 'moveStep', by: whole(9) - 4 },
      { type: 'move', by: 'bar', step: whole(5) - 2 },
      { type: 'addBar' },
      { type: 'duplicateBar' },
      { type: 'deleteBar' },
      { type: 'selectBars', step: whole(3) - 1 },
      { type: 'copyBars' },
      { type: 'pasteBars' },
      { type: 'setExerciseSettings', settings: { leadHand: next() < 0.5 ? 'L' : 'R' } },
      { type: 'undo' },
      { type: 'redo' },
    ]
    let state = start
    for (let i = 0; i < 150; i++) {
      const options = commands(state.exercise.bars.length)
      state = applyDarbukaEdit(state, options[whole(options.length)])
      if (next() < 0.1) state = { ...state, exercise: withLoopRange(state.exercise, next() < 0.5 ? null : { first: 0, last: whole(state.exercise.bars.length) }) }
      valid(state)
      const { cursor, exercise } = state
      expect(exercise.bars[cursor.bar]).toBeDefined()
      expect(cursor.position).toBeGreaterThanOrEqual(0)
      expect(cursor.position).toBeLessThan(steps)
    }
    const unlooped = { ...state, exercise: withLoopRange(state.exercise, null) }
    expect(played(unlooped)).toEqual(printed(unlooped))
    const travel = (type: 'undo' | 'redo') => {
      while (state.history[type].length > 0) valid((state = after(state, { type })))
      return { bars: written(state), leadHand: state.exercise.leadHand }
    }
    const end = travel('redo')
    expect(travel('undo')).toEqual({ bars: written(start), leadHand: 'R' })
    expect(travel('redo')).toEqual(end)
  })
})

describe('what a step shows', () => {
  it('is its stroke, struck or held, or a rest, and says so with its place', () => {
    const saidi = exercise('4/4', 'D-T-..D-D-..T-..')
    expect(darbukaSteps(saidi.bars[0], '4/4').slice(0, 5)).toEqual([
      { stroke: 'D', held: false },
      { stroke: 'D', held: true },
      { stroke: 'T', held: false },
      { stroke: 'T', held: true },
      { stroke: null, held: false },
    ])
    expect([0, 3, 5, 6, 12].map((position) => stepLabel(saidi, { bar: 0, position }))).toEqual([
      'Bar 1, beat 1: Dum',
      'Bar 1, beat 1 a: Tek, held',
      'Bar 1, beat 2 e: rest',
      'Bar 1, beat 2 &: Dum',
      'Bar 1, beat 4: Tek',
    ])
  })
})

describe('the keys', () => {
  const state: DarbukaEditorState = { ...newEditorState(exercise('2/4', 'D.......')), cursor: { bar: 0, position: 3 } }
  const press = (key: string, held: Partial<KeyPress> = {}): KeyPress => ({ key, ctrlKey: false, shiftKey: false, altKey: false, metaKey: false, ...held })
  const command = (key: string, held?: Partial<KeyPress>) => darbukaKeyCommand(press(key, held), state)

  it('choose a stroke or Hold, tap, clear and move by a step', () => {
    expect(['d', 't', 'k', 'K', '-'].map((key) => command(key))).toEqual(['D', 'T', 'K', 'K', 'hold'].map((choice) => ({ type: 'chooseStroke', choice })))
    expect(command('Enter')).toEqual({ type: 'tapStep', bar: 0, position: 3 })
    expect([command('Delete'), command('Backspace')]).toEqual([{ type: 'clearStep' }, { type: 'clearStep' }])
    expect([command('ArrowLeft'), command('ArrowRight')]).toEqual([{ type: 'moveStep', by: -1 }, { type: 'moveStep', by: 1 }])
  })

  it('are the kit’s for bars, the ends, undo and redo', () => {
    const ctrl = { ctrlKey: true }
    const shared: [string, Partial<KeyPress>?][] = [
      ['ArrowUp'], ['ArrowDown'], ['Home'], ['End'],
      ['ArrowLeft', ctrl], ['ArrowRight', ctrl], ['Enter', ctrl], ['d', ctrl], ['Backspace', ctrl], ['c', ctrl], ['v', ctrl], ['z', ctrl],
      ['z', { ctrlKey: true, shiftKey: true }], ['ArrowLeft', { shiftKey: true }], ['ArrowRight', { shiftKey: true }],
    ]
    for (const [key, held] of shared) {
      expect(command(key, held)).not.toBeNull()
      expect(command(key, held)).toEqual(commandForKey(press(key, held)))
    }
  })

  it('are nothing else: not Tab or the kit’s marks, nor a browser’s or another program’s', () => {
    for (const key of ['Tab', 'a', 'g', 'f', 'o', 'z', 'h', 'l', ' ', 'Escape', '?']) expect(command(key)).toBeNull()
    for (const key of ['d', 't', 'k', '-', 'Enter', 'Delete']) {
      expect(command(key, { altKey: true })).toBeNull()
      expect(command(key, { metaKey: true })).toBeNull()
    }
    for (const key of ['t', 'k', '-', 'Delete']) expect(command(key, { ctrlKey: true })).toBeNull()
    for (const key of ['d', 'k', 'Enter', 'Backspace']) expect(command(key, { shiftKey: true })).toBeNull()
  })
})

describe('whose command it is', () => {
  const kits: EditCommand[] = [
    { type: 'pickNote', row: 'snare', bar: 0, beat: 0, position: 0 },
    { type: 'toggleGridPosition', row: 'kick', bar: 0, beat: 0, position: 0 },
    { type: 'toggleMark', mark: 'accent', row: 'snare', bar: 0, beat: 0, position: 0 },
    { type: 'setBeatGrid', bar: 0, beat: 0, triplet: true },
    { type: 'tieOverBarline', bar: 1, row: 'snare' },
    { type: 'setTimeSignature', timeSignature: '3/4' },
    { type: 'move', by: 'beat', step: 1 },
    { type: 'rest', stepBack: true },
    { type: 'kicksInGaps', bar: 'all' },
    { type: 'resetOverrides' },
  ]

  it('is told apart, so the kit’s never reach the darbuka, nor the darbuka’s the kit', () => {
    expect(kits.filter((command) => isDarbukaCommand(command) || isStepCommand(command))).toEqual([])
    expect(isDarbukaCommand({ type: 'move', by: 'bar', step: 1 })).toBe(true)
    expect(isStepCommand({ type: 'clearStep' })).toBe(true)
    expect(isStepCommand({ type: 'addBar' })).toBe(false)
  })

  it('is refused by a rhythm when it would change it', () => {
    const changes: DarbukaCommand[] = [
      { type: 'tapStep', bar: 0, position: 0 },
      { type: 'holdThrough', bar: 0, position: 0, through: 1 },
      { type: 'clearStep' },
      { type: 'clearBar' },
      { type: 'addBar' },
      { type: 'pasteBars' },
      { type: 'deleteBar' },
      { type: 'undo' },
    ]
    expect(changes.filter((command) => builtInAccepts('rhythm:maqsum', command))).toEqual([])
    expect(builtInAccepts('rhythm:maqsum', { type: 'moveStep', by: 1 })).toBe(true)
  })
})
