// The darbuka editor's commands, as a pure reducer over the editor state, and its key map. Stroke
// first: a stroke, or Hold, is chosen, then the steps that take it are tapped. Every bar it leaves has
// its attacks in order, none overlapping and none past the barline. The kit's editor is `editor.ts`.

import type { BarSelection, EditCommand, History, KeyPress } from './editor'
import { UNDO_LIMIT, commandForKey, selectedBars } from './editor'
import { countLabels } from './limbs'
import type { DarbukaAttack, DarbukaBar, DarbukaExercise, DarbukaStroke, DarbukaTimeSignature, Hand, LoopRange } from './model'
import { DARBUKA_STROKES, STROKE_NAME, darbukaBarLength, loopRangeAfterDelete, loopRangeAfterInsert, withLoopRange } from './model'

/** A step of a darbuka bar: a sixteenth, counted from 0 in its bar as an attack's position is. */
export interface DarbukaStep {
  bar: number
  position: number
}

/** What a tap on a step writes: a stroke, or a hold of the stroke before it. */
export type StrokeChoice = DarbukaStroke | 'hold'

/** The choices, in the order the editor offers them. */
export const STROKE_CHOICES: readonly StrokeChoice[] = [...DARBUKA_STROKES, 'hold']

/** The editor with a darbuka exercise open. */
export interface DarbukaEditorState {
  exercise: DarbukaExercise
  /** The selected step, which the keys act on. */
  cursor: DarbukaStep
  selection: BarSelection | null
  /** Bars copied with Ctrl+C and the time signature they were in, kept for the session only. */
  clipboard: { bars: DarbukaBar[]; timeSignature: DarbukaTimeSignature } | null
  history: History<Snapshot>
  /** What a tap writes. Not saved, and not part of the undo history. */
  choice: StrokeChoice
}

/** The exercise and the cursor as they were before a change, to go back to. */
interface Snapshot {
  bars: DarbukaBar[]
  leadHand: Hand
  cursor: DarbukaStep
  /** Taken back only with a change that added or deleted bars, which moved it. */
  loopRange: LoopRange | null
}

/** The commands only the darbuka's editor has. */
export type StepCommand =
  | { type: 'chooseStroke'; choice: StrokeChoice }
  /**
   * A tap on a step, which moves the cursor there. With a stroke chosen: an empty step takes it for one
   * step; a step struck with another stroke takes the chosen one, its length kept; one struck with
   * the same stroke is cleared, its hold with it; and a held step is struck, taking the rest of the
   * hold with it. With Hold chosen: an empty step right after a stroke or its hold is held too, a
   * held step ends the hold just before it, and any other step stays as it is.
   */
  | ({ type: 'tapStep' } & DarbukaStep)
  /**
   * A drag on a stroke: holds the one sounding at a step through the step `through` of the same bar,
   * stopping at the next stroke or the barline and never shorter than one step, and moves the cursor
   * to where it's struck.
   */
  | ({ type: 'holdThrough'; through: number } & DarbukaStep)
  /** Clears the stroke sounding at the cursor, its hold with it. */
  | { type: 'clearStep' }
  /** Clears every stroke in the cursor's bar. */
  | { type: 'clearBar' }
  /** Moves the cursor by steps, into the bar before or after, stopping at the ends of the exercise. */
  | { type: 'moveStep'; by: number }

/** The kit's commands that go for the darbuka too, as they act on whole bars, the history or the lead hand. */
const SHARED = ['moveTo', 'jump', 'addBar', 'duplicateBar', 'deleteBar', 'selectBars', 'copyBars', 'pasteBars', 'setExerciseSettings', 'undo', 'redo'] as const

type SharedCommand = Extract<EditCommand, { type: (typeof SHARED)[number] }> | { type: 'move'; by: 'bar'; step: number }

/** Every command the darbuka's editor takes. */
export type DarbukaCommand = StepCommand | SharedCommand

const STEP_COMMANDS: Record<StepCommand['type'], true> = { chooseStroke: true, tapStep: true, holdThrough: true, clearStep: true, clearBar: true, moveStep: true }

/** Whether a command is the darbuka's alone, which the kit's editor doesn't take. */
export function isStepCommand(command: EditCommand | StepCommand): command is StepCommand {
  return command.type in STEP_COMMANDS
}

/** Whether the darbuka's editor takes a command: its own, and the kit's that go for both. */
export function isDarbukaCommand(command: EditCommand | StepCommand): command is DarbukaCommand {
  return isStepCommand(command) || (command.type === 'move' ? command.by === 'bar' : SHARED.some((type) => type === command.type))
}

/**
 * Applies a command. Every change to the bars or the lead hand can be undone; moves, choosing a stroke
 * and copying can't. The loop range moves with its bars as bars are added and deleted.
 */
export function applyDarbukaEdit(state: DarbukaEditorState, command: DarbukaCommand): DarbukaEditorState {
  switch (command.type) {
    case 'chooseStroke':
      return { ...state, choice: command.choice }
    case 'selectBars':
      return selectBars(state, command.step)
    case 'undo':
    case 'redo':
      return { ...travel(state, command.type), selection: null }
  }
  const edited = edit(state, command)
  // Copying keeps the selection, so it can then be deleted; any other command ends it.
  const next = command.type === 'copyBars' ? edited : { ...edited, selection: null }
  if (next.exercise.bars === state.exercise.bars && next.exercise.leadHand === state.exercise.leadHand) return next
  return { ...next, history: { undo: [...state.history.undo, snapshot(state)].slice(-UNDO_LIMIT), redo: [] } }
}

function edit(state: DarbukaEditorState, command: Exclude<DarbukaCommand, { type: 'chooseStroke' | 'selectBars' | 'undo' | 'redo' }>): DarbukaEditorState {
  const { exercise, cursor } = state
  const { bars, timeSignature } = exercise
  switch (command.type) {
    case 'tapStep': {
      if (!onGrid(exercise, command)) return state
      const { bar, position } = command
      return withAttacks({ ...state, cursor: { bar, position } }, bar, tapped(bars[bar].attacks, position, state.choice))
    }
    case 'holdThrough': {
      if (!onGrid(exercise, command) || !Number.isInteger(command.through)) return state
      const { attacks } = bars[command.bar]
      const held = soundingAt(attacks, command.position)
      if (!held) return state
      const next = attacks[attacks.indexOf(held) + 1]
      const reach = (next?.position ?? darbukaBarLength(timeSignature)) - held.position
      const length = clamp(command.through + 1 - held.position, 1, reach)
      return withAttacks({ ...state, cursor: { bar: command.bar, position: held.position } }, command.bar, withLength(attacks, held, length))
    }
    case 'clearStep': {
      const { attacks } = bars[cursor.bar]
      const cleared = soundingAt(attacks, cursor.position)
      return cleared ? withAttacks(state, cursor.bar, attacks.filter((a) => a !== cleared)) : state
    }
    case 'clearBar':
      return bars[cursor.bar].attacks.length > 0 ? withAttacks(state, cursor.bar, []) : state
    case 'moveStep': {
      const steps = darbukaBarLength(timeSignature)
      const index = clamp(cursor.bar * steps + cursor.position + command.by, 0, bars.length * steps - 1)
      return { ...state, cursor: { bar: Math.floor(index / steps), position: index % steps } }
    }
    case 'move':
      return inBar(state, cursor.bar + command.step)
    case 'moveTo':
      return inBar(state, command.bar, clamp(command.beat * 4, 0, darbukaBarLength(timeSignature) - 4))
    case 'jump':
      return command.to === 'start' ? inBar(state, 0, 0) : inBar(state, bars.length - 1, darbukaBarLength(timeSignature) - 1)
    case 'addBar':
      return inBar(inserted(state, cursor.bar + 1, { attacks: [] }), cursor.bar + 1, 0)
    case 'duplicateBar':
      // The copy goes in front and the cursor stays with its own bar, as on the kit.
      return inBar(inserted(state, cursor.bar, bars[cursor.bar]), cursor.bar + 1)
    case 'deleteBar':
      return command.bar === undefined ? deleteBars(state, selectedBars(state)) : deleteBars(state, { first: command.bar, last: command.bar })
    case 'copyBars': {
      const { first, last } = selectedBars(state)
      return { ...state, clipboard: { bars: bars.slice(first, last + 1), timeSignature } }
    }
    case 'pasteBars': {
      if (state.clipboard?.timeSignature !== timeSignature) return state
      const pasted = state.clipboard.bars
      const { bar } = cursor
      return inBar(withBars(state, [...bars.slice(0, bar), ...pasted, ...bars.slice(bar + pasted.length)]), bar, 0)
    }
    case 'setExerciseSettings': {
      // It has no sticking mode, the kit's other such setting.
      const { leadHand = exercise.leadHand } = command.settings
      return leadHand === exercise.leadHand ? state : { ...state, exercise: { ...exercise, leadHand } }
    }
  }
}

/** A bar's attacks once a step is tapped with a stroke or Hold chosen (see `tapStep`); the same list if nothing changes. */
function tapped(attacks: DarbukaAttack[], position: number, choice: StrokeChoice): DarbukaAttack[] {
  const here = soundingAt(attacks, position)
  const struck = here?.position === position
  if (choice === 'hold') {
    if (struck) return attacks
    if (here) return withLength(attacks, here, position - here.position)
    const before = attacks.find((a) => a.position + a.length === position)
    return before ? withLength(attacks, before, before.length + 1) : attacks
  }
  if (struck) return here.stroke === choice ? attacks.filter((a) => a !== here) : attacks.map((a) => (a === here ? { ...a, stroke: choice } : a))
  const length = here ? here.position + here.length - position : 1
  const kept = here ? withLength(attacks, here, position - here.position) : attacks
  return [...kept, { stroke: choice, position, length }].sort((a, b) => a.position - b.position)
}

/** The attack struck at a position or held through it. */
function soundingAt(attacks: DarbukaAttack[], position: number): DarbukaAttack | undefined {
  return attacks.find((a) => a.position <= position && position < a.position + a.length)
}

function withLength(attacks: DarbukaAttack[], attack: DarbukaAttack, length: number): DarbukaAttack[] {
  return length === attack.length ? attacks : attacks.map((a) => (a === attack ? { ...a, length } : a))
}

const onGrid = ({ bars, timeSignature }: DarbukaExercise, { bar, position }: DarbukaStep) =>
  bars[bar] !== undefined && Number.isInteger(position) && position >= 0 && position < darbukaBarLength(timeSignature)

function withBars(state: DarbukaEditorState, bars: DarbukaBar[]): DarbukaEditorState {
  return { ...state, exercise: { ...state.exercise, bars } }
}

function withAttacks(state: DarbukaEditorState, bar: number, attacks: DarbukaAttack[]): DarbukaEditorState {
  const { bars } = state.exercise
  return attacks === bars[bar].attacks ? state : withBars(state, bars.map((b, i) => (i === bar ? { attacks } : b)))
}

/** The cursor put in a bar, kept inside the exercise, at `position` or else the one it was at. */
function inBar(state: DarbukaEditorState, bar: number, position = state.cursor.position): DarbukaEditorState {
  return { ...state, cursor: { bar: clamp(bar, 0, state.exercise.bars.length - 1), position } }
}

/** A bar inserted before bar `at`, and the loop range moved to match. */
function inserted(state: DarbukaEditorState, at: number, bar: DarbukaBar): DarbukaEditorState {
  const { bars, practice } = state.exercise
  const next = withBars(state, [...bars.slice(0, at), bar, ...bars.slice(at)])
  return { ...next, exercise: withLoopRange(next.exercise, loopRangeAfterInsert(practice.loopRange, at, 1)) }
}

/** Deletes a run of bars; deleting every bar leaves one silent bar. */
function deleteBars(state: DarbukaEditorState, { first, last }: BarSelection): DarbukaEditorState {
  const { bars, practice } = state.exercise
  // A lone silent bar is already what deleting it would leave.
  if (!bars[first] || (bars.length === 1 && bars[0].attacks.length === 0)) return state
  const kept = [...bars.slice(0, first), ...bars.slice(last + 1)]
  const next = withBars(state, kept.length > 0 ? kept : [{ attacks: [] }])
  const loopRange = loopRangeAfterDelete(practice.loopRange, first, last)
  const { bar } = state.cursor
  return inBar({ ...next, exercise: withLoopRange(next.exercise, loopRange) }, bar > last ? bar - (last - first + 1) : Math.min(bar, first))
}

/** Extends the bar selection by a bar, or starts one, moving the cursor to its moving end. */
function selectBars(state: DarbukaEditorState, step: number): DarbukaEditorState {
  const { first, last } = selectedBars(state)
  const anchor = state.cursor.bar === first ? last : first
  const moved = inBar(state, state.cursor.bar + step)
  const head = moved.cursor.bar
  return { ...moved, selection: { first: Math.min(anchor, head), last: Math.max(anchor, head) } }
}

function snapshot({ exercise: { bars, leadHand, practice }, cursor }: DarbukaEditorState): Snapshot {
  return { bars, leadHand, cursor, loopRange: practice.loopRange }
}

/** Goes back a change (undo) or forward again (redo), restoring the bars, the lead hand and the cursor. */
function travel(state: DarbukaEditorState, direction: 'undo' | 'redo'): DarbukaEditorState {
  const { undo, redo } = state.history
  const target = (direction === 'undo' ? undo : redo).at(-1)
  if (!target) return state
  const history =
    direction === 'undo' ? { undo: undo.slice(0, -1), redo: [...redo, snapshot(state)] } : { undo: [...undo, snapshot(state)], redo: redo.slice(0, -1) }
  const { bars, leadHand, cursor, loopRange } = target
  const exercise = { ...state.exercise, bars, leadHand }
  const resized = bars.length !== state.exercise.bars.length
  return { ...state, exercise: resized ? withLoopRange(exercise, loopRange) : exercise, cursor, history }
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

/** What a step shows: the stroke struck on it or held through it, or none for a rest. */
export interface StepView {
  stroke: DarbukaStroke | null
  held: boolean
}

/** A bar's steps as the editor shows them, one for each sixteenth. */
export function darbukaSteps({ attacks }: DarbukaBar, timeSignature: DarbukaTimeSignature): StepView[] {
  return Array.from({ length: darbukaBarLength(timeSignature) }, (_, position) => {
    const sounding = soundingAt(attacks, position)
    return { stroke: sounding?.stroke ?? null, held: sounding !== undefined && sounding.position !== position }
  })
}

/** A step's place and what's on it, in words: "Bar 1, beat 2 &: Tek", "…: Tek, held" or "…: rest". */
export function stepLabel({ bars, timeSignature }: DarbukaExercise, { bar, position }: DarbukaStep): string {
  const { stroke, held } = darbukaSteps(bars[bar], timeSignature)[position]
  const beat = Math.floor(position / 4)
  const subdivision = position % 4 === 0 ? '' : ` ${countLabels(beat, false, false)[position % 4]}`
  return `Bar ${bar + 1}, beat ${beat + 1}${subdivision}: ${stroke === null ? 'rest' : `${STROKE_NAME[stroke]}${held ? ', held' : ''}`}`
}

/** The keys that choose what a tap writes. K is the Ka here, never a kick. */
const CHOICE_KEYS: Readonly<Record<string, StrokeChoice>> = { d: 'D', t: 'T', k: 'K', '-': 'hold' }

/**
 * The command a key press gives in the darbuka's editor, or null: D, T, K and - choose a stroke or
 * Hold, ← and → move by a step, Enter taps the cursor's step, and Delete and Backspace clear its
 * stroke. ↑ and ↓, Home and End, and the keys for bars, undo and redo are the kit's. Tab gives none,
 * so it moves the focus.
 */
export function darbukaKeyCommand(press: KeyPress, state: DarbukaEditorState): DarbukaCommand | null {
  if (!press.ctrlKey && !press.altKey && !press.metaKey && !press.shiftKey) {
    const choice = CHOICE_KEYS[press.key.toLowerCase()]
    if (choice) return { type: 'chooseStroke', choice }
    if (press.key === 'ArrowLeft' || press.key === 'ArrowRight') return { type: 'moveStep', by: press.key === 'ArrowLeft' ? -1 : 1 }
    if (press.key === 'Enter') return { type: 'tapStep', ...state.cursor }
    if (press.key === 'Delete' || press.key === 'Backspace') return { type: 'clearStep' }
  }
  const command = commandForKey(press)
  return command && isDarbukaCommand(command) ? command : null
}
