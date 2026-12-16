// The grid editor's commands: a pure reducer over the editor state, and the key map that
// turns a key press into a command, so the UI only dispatches.

import type { DarbukaEditorState } from './darbukaEditor'
import { REST_FIGURE } from './figures'
import { fittedPractice } from './groove'
import type { Bar, DarbukaExercise, Exercise, KitExercise, Hand, PatternId, HihatFoot, Item, LoopRange, Mark, Row, TimeSignature } from './model'
import {
  ROWS,
  TICKS_PER_BEAT,
  beatIndex,
  isKitExercise,
  noteId,
  loopRangeAfterDelete,
  loopRangeAfterInsert,
  meter,
  restBar,
  withLoopRange,
  withLoopRangeInBars,
} from './model'
import type { PatternGrid, PatternStep } from './pattern'
import { withPatternFill } from './pattern'
import type { HandChoice, NoteSelection } from './selection'
import { selectAt, selectionAfterEdit, withHand } from './selection'
import type { BeatView, GridPoint, RowView } from './speller'
import {
  beatViews,
  clearBeatToDownbeat,
  fittedBars,
  kicksInGaps,
  placeItems,
  setBeat,
  setHold,
  slotTicks,
  toggleHit,
  toggleMark,
  toggleTie,
} from './speller'
import type { NoteSticking } from './sticking'
import { mirrored, opposite, overrideCount, sticking, withOverride, withoutOverride } from './sticking'

export interface Cursor {
  bar: number
  beat: number
  /** The row the keyboard's edits act on. */
  row: Row
}

/** A run of whole bars, first to last inclusive. The cursor sits on one end of it. */
export interface BarSelection {
  first: number
  last: number
}

/**
 * The open exercise and where the drummer is in it: the kit's editor or the darbuka's, by the
 * exercise's instrument. Both have a cursor with its bar, a bar selection, a clipboard and an undo
 * history, each in its own instrument's shape.
 */
export type EditorState = KitEditorState | DarbukaEditorState

/** The editor with a drum kit exercise open, which is all that its commands (`applyEdit`) and views take. */
export interface KitEditorState {
  exercise: KitExercise
  cursor: Cursor
  selection: BarSelection | null
  /** Bars copied with Ctrl+C and the time signature they were in, kept for the session only. */
  clipboard: { bars: Bar[]; timeSignature: TimeSignature } | null
  history: History<Snapshot>
  /**
   * The pending grid: beats (bar × beats + beat) switched to the triplet grid whose notes read the same
   * on either grid (empty, or only a downbeat), so can't say so yet. Not saved; a beat leaves it
   * when a hit fixes its grid or its content changes by any other command.
   */
  pendingGrid: number[]
  /**
   * The selected note, which the bar editor rings and the note inspector and keys act on (ADR 0020),
   * or null. Every edit carries it along with its note (`selectionAfterEdit`), and clears it when
   * the note goes or a bar is deleted. Not saved, and not part of the undo history.
   */
  noteSelection: NoteSelection | null
}

export function isKitEditor(state: EditorState): state is KitEditorState {
  return isKitExercise(state.exercise)
}

/** The exercise settings that are edited like its notes: every change to them can be undone. */
export type ExerciseSettings = Pick<KitExercise, 'sticking' | 'leadHand'>

const SETTING_KEYS: readonly (keyof ExerciseSettings)[] = ['sticking', 'leadHand']

/** The bars, settings and cursor as they were before a change, to go back to. */
interface Snapshot {
  bars: Bar[]
  timeSignature: TimeSignature
  /** Taken back only with a change of time signature, which may have turned them off. */
  pattern: PatternId
  hihatFoot: HihatFoot
  settings: ExerciseSettings
  cursor: Cursor
  pendingGrid: number[]
  /** Taken back only with a change that added or deleted bars, which moved it. */
  loopRange: LoopRange | null
}

/** The states an editor can go back and forward to, the nearest last. */
export interface History<State> {
  undo: State[]
  redo: State[]
}

/** How many changes back undo can go. */
export const UNDO_LIMIT = 200

export type EditCommand =
  /**
   * A click on a grid position in the bar editor: on an empty position, or one a note is held
   * through, adds a hit and selects it; on a hit selects it, or removes it if it's already the
   * selected note. Moves the cursor to the beat and row either way.
   */
  | ({ type: 'pickNote' } & GridPoint)
  /** Selects the note struck at or held through a grid position, or with null clears the selection. */
  | { type: 'selectNote'; at: GridPoint | null }
  /** Removes the selected note, its hold with it; with nothing selected, does nothing. */
  | { type: 'deleteNote' }
  /** Sets the selected snare note's hand: Auto (the computed sticking) or R or L (`withHand`). */
  | { type: 'setHand'; hand: HandChoice }
  /**
   * Makes the selected note's hold `by` grid positions longer or shorter, within its bar: never
   * shorter than its own position, never past the bar's end. Refused, leaving all as it was, with
   * nothing selected.
   */
  | { type: 'changeHold'; by: number }
  /**
   * A click on a beat's grid position in a row (from 0, on the beat's grid): turns a hit there on
   * or off, and moves the cursor to that beat and row without advancing.
   */
  | ({ type: 'toggleGridPosition' } & GridPoint)
  /**
   * A tap on a grid position with a mark tool held: toggles that mark on the snare note struck
   * there, adding the hit with the mark where there is none, and moves the cursor as a click does.
   * Marks are snare-only, so in the kick row only the cursor moves.
   */
  | ({ type: 'toggleMark'; mark: Mark } & GridPoint)
  /**
   * A drag on a note in the beat strip: sets where the hold of the note sounding at `from` ends (at
   * `to` in the same row, which is not held), and moves the cursor to `from`'s beat and row
   * without advancing.
   */
  | { type: 'setHold'; from: GridPoint; to: GridPoint }
  /**
   * A beat card's 16ths | trip switch or its menu: puts the beat on the triplet or the
   * sixteenth grid, keeping each row's note on the downbeat and clearing the others, and moves the
   * cursor to that beat without advancing.
   */
  | { type: 'setBeatGrid'; bar: number; beat: number; triplet: boolean }
  /** Moves the cursor by beats or bars, stopping at the ends of the exercise. */
  | { type: 'move'; by: 'beat' | 'bar'; step: number }
  | { type: 'moveTo'; bar: number; beat: number }
  /** Tab: moves the cursor to the other row. */
  | { type: 'moveRow' }
  /** To the first or last beat of the exercise. */
  | { type: 'jump'; to: 'start' | 'end' }
  /**
   * Turns the cursor beat into a rest in the cursor row, then steps back a beat (Backspace) or
   * stays (Delete).
   */
  | { type: 'rest'; stepBack: boolean }
  /** A beat card's menu: turns a beat into a rest in both rows, and moves the cursor to it. */
  | { type: 'restBeat'; bar: number; beat: number }
  /**
   * A beat card's menu: ties a bar's first beat in a row into the last note of the bar before, or
   * unties it, and moves the cursor to that beat and row. Refused, leaving all as it was, where
   * `canTieOverBarline` says no. A beat on the pending grid stays there: it still reads the same.
   */
  | { type: 'tieOverBarline'; bar: number; row: Row }
  /** Adds a bar of rests after the cursor bar. */
  | { type: 'addBar' }
  | { type: 'duplicateBar' }
  /** Deletes the given bar, or else the selected bars, or else the cursor bar. */
  | { type: 'deleteBar'; bar?: number }
  /** Extends the bar selection by a bar, moving the cursor to its moving end. */
  | { type: 'selectBars'; step: number }
  /** Copies the selected bars, or else the cursor bar. */
  | { type: 'copyBars' }
  /** Pastes the copied bars over the bars from the cursor bar on, growing the exercise if needed. */
  | { type: 'pasteBars' }
  | { type: 'setExerciseSettings'; settings: Partial<ExerciseSettings> }
  /**
   * The Time group's time signature: every bar keeps its first beats and is cut or padded with
   * rests to the new bar's, as `withBeatsPerBar` does. Between simple and compound time, a beat
   * not on the new time's grid keeps only its downbeat, as a grid switch does. A pattern or hi-hat
   * foot the new time signature doesn't offer is turned off. The cursor stays in its bar.
   */
  | { type: 'setTimeSignature'; timeSignature: TimeSignature }
  /**
   * The bar ⋯ menu's "Fill with pattern…": replaces both rows of a bar with a sticking pattern on
   * the grid given, as `withPatternFill` lays it, and moves the cursor to the bar's first beat.
   */
  | { type: 'fillPattern'; bar: number; pattern: PatternStep[]; grid: PatternGrid }
  /**
   * The bar ⋯ menu's "Kicks in the gaps": puts a kick wherever neither row strikes, on the grid
   * each beat is on, as `kicksInGaps` does, in one bar (moving the cursor to its first beat) or in
   * every bar. The sticking is left as it was.
   */
  | { type: 'kicksInGaps'; bar: number | 'all' }
  /**
   * Sets the opposite hand as a sticking override on a struck note, or clears its override. Does
   * nothing while sticking is hidden.
   */
  | { type: 'flipOverride'; note: OverrideTarget }
  | { type: 'resetOverrides' }
  | { type: 'undo' }
  | { type: 'redo' }

/** A struck note, by its id. */
export type OverrideTarget = { id: string }

/** The parts of a key press the key map reads, as `KeyboardEvent` reports them. */
export interface KeyPress {
  key: string
  ctrlKey: boolean
  altKey: boolean
  metaKey: boolean
  shiftKey: boolean
}

export function newEditorState(exercise: KitExercise): KitEditorState
export function newEditorState(exercise: DarbukaExercise): DarbukaEditorState
export function newEditorState(exercise: Exercise): EditorState
export function newEditorState(exercise: Exercise): EditorState {
  if (!isKitExercise(exercise)) {
    return { exercise, cursor: { bar: 0, position: 0 }, selection: null, clipboard: null, history: { undo: [], redo: [] }, choice: 'D' }
  }
  return {
    exercise,
    cursor: { bar: 0, beat: 0, row: 'snare' },
    selection: null,
    clipboard: null,
    history: { undo: [], redo: [] },
    pendingGrid: [],
    noteSelection: null,
  }
}

/** The editor with its exercise changed outside the undo history (its tempo, name or folder), all else as it was. */
export function withExercise(state: EditorState, exercise: Exercise): EditorState {
  if (isKitEditor(state)) return isKitExercise(exercise) ? { ...state, exercise } : newEditorState(exercise)
  return isKitExercise(exercise) ? newEditorState(exercise) : { ...state, exercise }
}

/**
 * Whether a bar's first beat in a row offers "Tie over the barline": it is tied over already, or
 * it could be, as its downbeat is a hit and the bar before ends in a note in that row. Never on the
 * exercise's first beat.
 */
export function canTieOverBarline(state: KitEditorState, bar: number, row: Row): boolean {
  return tiedOverBarline(state.exercise.bars, bar, row) !== null
}

/**
 * The id of the snare note struck at a grid position, as the editor shows its grid, for a
 * long-press to flip its sticking; null where there is no hand to flip: a rest, a hold, the kick
 * row, or sticking off.
 */
export function stickingNoteAt(state: KitEditorState, { row, bar, beat, position }: GridPoint): string | null {
  const view = editorBeatViews(state)[bar]?.[beat]
  if (row !== 'snare' || !view || view.snare.positions[position] !== 'hit') return null
  const id = noteId('snare', bar, beat * TICKS_PER_BEAT + slotTicks(view.triplet)[position])
  return sticking(state.exercise).find((n) => n.noteId === id)?.shown ? id : null
}

/**
 * The marks on the snare note struck at a grid position, as the editor shows its grid, for its cell
 * to show; none where no snare note is struck.
 */
export function marksAt(state: KitEditorState, { row, bar, beat, position }: GridPoint): Mark[] {
  const view = editorBeatViews(state)[bar]?.[beat]
  if (row !== 'snare' || view?.snare.positions[position] !== 'hit') return []
  const tick = beat * TICKS_PER_BEAT + slotTicks(view.triplet)[position]
  const struck = placeItems(state.exercise.bars, 'snare').find((p) => p.bar === bar && p.start === tick && !p.continuation)?.item
  if (struck?.kind !== 'note') return []
  return [...(struck.dynamic ? [struck.dynamic] : []), ...(struck.grace ? [struck.grace] : []), ...(struck.roll ? [struck.roll] : [])]
}

/** The bars with a bar's first beat in a row tied over the barline or untied, or null if it can't be. */
function tiedOverBarline(bars: Bar[], bar: number, row: Row): Bar[] | null {
  if (bar < 1 || bar >= bars.length) return null
  const toggled = toggleTie(bars, row, bar, 0)
  return toggled === bars ? null : toggled
}

/** Each bar's four beats as the editor shows them: beats on the pending grid read as triplets. */
export function editorBeatViews(state: KitEditorState): BeatView[][] {
  return beatViews(state.exercise.bars, tripletGrid(state))
}

/**
 * The square of a bar's grid being heard at a tick, as the editor shows its beats: the one on the tick, or
 * the last before it for a groove hit between squares. Null past the bar's end, or for a bar that isn't there.
 */
export function squareAt(state: KitEditorState, bar: number, tick: number): { beat: number; position: number } | null {
  const beat = Math.floor(tick / TICKS_PER_BEAT)
  const view = editorBeatViews(state)[bar]?.[beat]
  if (!view) return null
  return { beat, position: slotTicks(view.triplet).filter((slot) => slot <= tick % TICKS_PER_BEAT).length - 1 }
}

/**
 * Applies a command. Every change to the bars can be undone; moves and copying can't. The loop
 * range moves with its bars as bars are added and deleted, and is kept inside the bars left.
 */
export function applyEdit(state: KitEditorState, command: EditCommand): KitEditorState {
  switch (command.type) {
    case 'pickNote':
      return pickNote(state, command)
    case 'selectNote': {
      const noteSelection = command.at && selectAt(state.exercise, command.at)
      return noteSelection === state.noteSelection ? state : { ...state, noteSelection }
    }
    case 'deleteNote':
      return state.noteSelection ? applyEdit(state, { ...state.noteSelection, type: 'toggleGridPosition' }) : state
    case 'changeHold': {
      const hold = holdOf(state)
      if (!hold || !state.noteSelection) return state
      const length = Math.min(Math.max(1, hold.length + command.by), hold.reach)
      if (length === hold.length) return state
      const end = hold.positions[hold.index + length] ?? hold.barEnd
      return applyEdit(state, { type: 'setHold', from: state.noteSelection, to: { row: state.noteSelection.row, bar: state.noteSelection.bar, ...end } })
    }
  }
  const next = command.type === 'selectBars' ? selectBars(state, command.step) : record(state, command)
  const exercise = withLoopRangeInBars(next.exercise)
  const edited = exercise === next.exercise ? next : { ...next, exercise }
  // The bar that takes a deleted one's place can have a note where the selected one was.
  const noteSelection = command.type === 'deleteBar' ? null : selectionAfterEdit(state.exercise, edited.exercise, state.noteSelection)
  return noteSelection === edited.noteSelection ? edited : { ...edited, noteSelection }
}

/** What the note inspector shows of the selected note. */
export interface SelectedNoteInfo {
  /** "Snare · bar 2, beat 2 &": the row, the bar, the beat and the position's name. */
  label: string
  /** How long the note sounds in its bar, in ticks, and that said in note values ("1 eighth"). */
  ticks: number
  holdLabel: string
  canShorten: boolean
  canLengthen: boolean
  /**
   * A snare note's hand, as the sticking computes it and as an override sets it, both as shown
   * under the Lead hand; null for a kick, or with sticking off.
   */
  hand: { computed: Hand; override: Hand | undefined } | null
}

/** The selected note, described for the note inspector; null with nothing selected. */
export function selectedNoteInfo(state: KitEditorState): SelectedNoteInfo | null {
  const selection = state.noteSelection
  const hold = holdOf(state)
  if (!selection || !hold) return null
  const { compound } = meter(state.exercise.timeSignature)
  const view = editorBeatViews(state)[selection.bar][selection.beat]
  const names = compound ? ['', 'la', 'li'] : view.triplet ? ['', 'trip', 'let'] : ['', 'e', '&', 'a']
  const place = names[selection.position] ? ` ${names[selection.position]}` : ''
  const label = `${selection.row === 'snare' ? 'Snare' : 'Kick'} · bar ${selection.bar + 1}, beat ${selection.beat + 1}${place}`
  const ticks = hold.ticks
  const start = selection.beat * TICKS_PER_BEAT + slotTicks(view.triplet)[selection.position]
  const note = sticking(state.exercise).find((n) => n.noteId === noteId(selection.row, selection.bar, start))
  const hand = note?.row === 'snare' && note.computed ? { computed: note.computed, override: note.override } : null
  return { label, ticks, holdLabel: holdLabel(ticks, compound), canShorten: hold.length > 1, canLengthen: hold.canLengthen, hand }
}

/** A note's length in ticks said as note values: in sixteenths and eighths, or in compound time eighths. */
export function holdLabel(ticks: number, compound: boolean): string {
  const named: Record<number, string> = compound
    ? { 4: '1 eighth', 8: '2 eighths', 12: '1 beat' }
    : { 3: '1 sixteenth', 4: '1 triplet', 6: '1 eighth', 8: '2 triplets', 9: 'dotted eighth', 12: '1 beat' }
  if (named[ticks]) return named[ticks]
  const beats = Number((ticks / TICKS_PER_BEAT).toFixed(2))
  return `${beats} beat${beats === 1 ? '' : 's'}`
}

/**
 * The selected note's row in its bar as a list of grid positions, where the note is in it
 * (`index`), how many positions it sounds through there (`length`, from 1), how long that is in
 * ticks, the point just past the bar's last position, and how many positions it could reach:
 * up to the bar's end or the next hit, where a hold stops.
 */
function holdOf(state: KitEditorState) {
  const selection = state.noteSelection
  const beats = selection && editorBeatViews(state)[selection.bar]
  if (!selection || !beats) return null
  const positions = beats.flatMap((view, beat) => view[selection.row].positions.map((shown, position) => ({ beat, position, shown, triplet: view.triplet })))
  const index = positions.findIndex((p) => p.beat === selection.beat && p.position === selection.position)
  if (index < 0) return null
  let length = 1
  while (positions[index + length]?.shown === 'hold') length++
  const tickAt = (i: number) => {
    const p = positions[i]
    return p ? p.beat * TICKS_PER_BEAT + slotTicks(p.triplet)[p.position] : beats.length * TICKS_PER_BEAT
  }
  const last = beats.length - 1
  let reach = length
  while (index + reach < positions.length && positions[index + reach].shown !== 'hit') reach++
  return {
    reach,
    canLengthen: reach > length,
    positions: positions.map(({ beat, position }) => ({ beat, position })),
    index,
    length,
    ticks: tickAt(index + length) - tickAt(index),
    barEnd: { beat: last, position: beats[last][selection.row].positions.length },
  }
}

/** `pickNote`: adds a hit where none is struck and selects it; selects a hit, or removes the selected one. */
function pickNote(state: KitEditorState, { row, bar, beat, position }: GridPoint): KitEditorState {
  const point = { row, bar, beat, position }
  const shown = editorBeatViews(state)[bar]?.[beat]?.[row].positions[position]
  if (shown === undefined) return state
  const picked = state.noteSelection
  const again = picked?.row === row && picked.bar === bar && picked.beat === beat && picked.position === position
  // On a hit already selected, the toggle removes it, and `selectAt` finds no note to select.
  const added = shown !== 'hit' || again ? applyEdit(state, { type: 'toggleGridPosition', ...point }) : state
  if (shown === 'hit' && again) return added
  return { ...added, cursor: { bar, beat, row }, noteSelection: selectAt(added.exercise, point) }
}

/** The commands that go through the undo history. */
type RecordedCommand = Exclude<EditCommand, { type: 'selectBars' | 'pickNote' | 'selectNote' | 'deleteNote' | 'changeHold' }>

/**
 * The beat strip's own edits, which look after the pending grid themselves. A tie over the barline
 * leaves it as it was: a beat on it holds only its downbeat, tied or struck.
 */
const GRID_COMMANDS = new Set<EditCommand['type']>(['toggleGridPosition', 'toggleMark', 'setBeatGrid', 'setHold', 'tieOverBarline', 'fillPattern'])

function record(state: KitEditorState, command: RecordedCommand): KitEditorState {
  if (command.type === 'undo' || command.type === 'redo') return clearSelection(travel(state, command.type))
  // Copying keeps the selection, so it can then be deleted; any other command ends it.
  const edited = withPendingGridChecked(state, edit(state, command), command)
  const next = command.type === 'copyBars' ? edited : clearSelection(edited)
  const sameGrid = next.pendingGrid === state.pendingGrid
  const sameTime = next.exercise.timeSignature === state.exercise.timeSignature
  if (next.exercise.bars === state.exercise.bars && sameSettings(next.exercise, state.exercise) && sameTime && sameGrid) return next
  const undo = [...state.history.undo, snapshot(state)].slice(-UNDO_LIMIT)
  return { ...next, history: { undo, redo: [] } }
}

/** The pending grid with a beat in it or out of it. */
function withPending(pendingGrid: number[], index: number, pending: boolean): number[] {
  const others = pendingGrid.filter((i) => i !== index)
  return pending ? [...others, index] : others
}

/**
 * After any command but the grid's own, the pending grid keeps only the beats whose content it
 * left as it was; a change to the number of bars clears it.
 */
function withPendingGridChecked(before: KitEditorState, after: KitEditorState, command: RecordedCommand): KitEditorState {
  const { pendingGrid } = after
  if (GRID_COMMANDS.has(command.type) || pendingGrid.length === 0 || after.exercise.bars === before.exercise.bars) return after
  if (after.exercise.bars.length !== before.exercise.bars.length) return { ...after, pendingGrid: [] }
  const was = beatViews(before.exercise.bars).flat()
  const now = beatViews(after.exercise.bars).flat()
  const kept = pendingGrid.filter((i) => sameBeatView(was[i], now[i]))
  return kept.length === pendingGrid.length ? after : { ...after, pendingGrid: kept }
}

/** Two views of a beat that read the same. Figures are compared as `FIGURES`' own objects. */
function sameBeatView(a: BeatView, b: BeatView): boolean {
  return a.triplet === b.triplet && ROWS.every((row) => sameRowView(a[row], b[row]))
}

/** Two views of one row of a beat that read the same. */
function sameRowView(a: RowView, b: RowView): boolean {
  return (
    a.figure === b.figure &&
    a.hits === b.hits &&
    a.tiedInto === b.tiedInto &&
    a.cutShort === b.cutShort &&
    a.positions.length === b.positions.length &&
    a.positions.every((position, i) => position === b.positions[i])
  )
}

/**
 * The pending grid once a click or a drag has written `bars`. Of the beats from `first` to `last`,
 * one the editor showed on the triplet grid stays there while the new bars don't write it as a
 * triplet group (it reads the same on either grid); beats outside them keep their place in it.
 */
function pendingGridAfter(state: KitEditorState, bars: Bar[], first = 0, last = Infinity): number[] {
  const before = editorBeatViews(state).flat()
  const after = beatViews(bars).flat()
  const outside = state.pendingGrid.filter((i) => i < first || i > last)
  const inside = before.flatMap((view, i) => (i >= first && i <= last && view.triplet && !after[i].triplet ? [i] : []))
  return [...outside, ...inside]
}

function clearSelection(state: KitEditorState): KitEditorState {
  return state.selection ? { ...state, selection: null } : state
}

function snapshot(state: KitEditorState): Snapshot {
  const { exercise } = state
  const settings = Object.fromEntries(SETTING_KEYS.map((k) => [k, exercise[k]])) as ExerciseSettings
  const { cursor, pendingGrid } = state
  const { bars, timeSignature, practice } = exercise
  const { pattern, hihatFoot, loopRange } = practice
  return { bars, timeSignature, pattern, hihatFoot, settings, cursor, pendingGrid, loopRange }
}

const sameSettings = (a: ExerciseSettings, b: ExerciseSettings) => SETTING_KEYS.every((k) => a[k] === b[k])

/** Goes back a change (undo) or forward again (redo), restoring the bars and the cursor. */
function travel(state: KitEditorState, direction: 'undo' | 'redo'): KitEditorState {
  const { undo, redo } = state.history
  const target = (direction === 'undo' ? undo : redo).at(-1)
  if (!target) return state
  const history =
    direction === 'undo'
      ? { undo: undo.slice(0, -1), redo: [...redo, snapshot(state)] }
      : { undo: [...undo, snapshot(state)], redo: redo.slice(0, -1) }
  const { timeSignature } = target
  const retimed = timeSignature !== state.exercise.timeSignature
  const { pattern, hihatFoot } = target
  const practice = retimed ? { ...state.exercise.practice, pattern, hihatFoot } : state.exercise.practice
  const exercise = { ...state.exercise, bars: target.bars, timeSignature, practice, ...target.settings }
  const resized = target.bars.length !== state.exercise.bars.length
  const { cursor, pendingGrid } = target
  return { ...state, exercise: resized ? withLoopRange(exercise, target.loopRange) : exercise, cursor, pendingGrid, history }
}

function edit(state: KitEditorState, command: Exclude<RecordedCommand, { type: 'undo' | 'redo' }>): KitEditorState {
  switch (command.type) {
    case 'toggleGridPosition':
    case 'toggleMark': {
      const moved = moveTo(state, command.bar, command.beat, command.row)
      const { bar, beat } = moved.cursor
      const index = beatIndex(bar, beat, beatsIn(state))
      const pending = tripletGrid(state).includes(index) || undefined
      const { row, position } = command
      const bars =
        command.type === 'toggleMark'
          ? toggleMark(state.exercise.bars, row, bar, beat, position, command.mark, pending)
          : toggleHit(state.exercise.bars, row, bar, beat, position, pending)
      if (bars === state.exercise.bars) return moved
      // A beat on the triplet grid stays there while it reads the same on either grid.
      return { ...withBars(moved, bars), pendingGrid: pendingGridAfter(state, bars, index, index) }
    }
    case 'setBeatGrid': {
      // In compound time every beat is three eighths.
      if (meter(state.exercise.timeSignature).compound) return state
      const moved = moveTo(state, command.bar, command.beat)
      const { bar, beat } = moved.cursor
      if (editorBeatViews(state)[bar][beat].triplet === command.triplet) return moved
      const bars = clearBeatToDownbeat(state.exercise.bars, bar, beat)
      const pendingGrid = withPending(state.pendingGrid, beatIndex(bar, beat, beatsIn(state)), command.triplet)
      return { ...withBars(moved, bars), pendingGrid }
    }
    case 'setHold': {
      const moved = moveTo(state, command.from.bar, command.from.beat, command.from.row)
      const bars = setHold(state.exercise.bars, command.from, command.to, tripletGrid(state))
      if (bars === state.exercise.bars) return moved
      // As with a click: a beat on the triplet grid stays there while it reads the same on either.
      return { ...withBars(moved, bars), pendingGrid: pendingGridAfter(state, bars) }
    }
    case 'rest': {
      const { bar, beat, row } = state.cursor
      const rested = restBeat(state, bar, beat, [row])
      return command.stepBack ? edit(rested, { type: 'move', by: 'beat', step: -1 }) : rested
    }
    case 'restBeat': {
      const moved = moveTo(state, command.bar, command.beat)
      return restBeat(moved, moved.cursor.bar, moved.cursor.beat, ROWS)
    }
    case 'tieOverBarline': {
      const bars = tiedOverBarline(state.exercise.bars, command.bar, command.row)
      return bars ? withBars(moveTo(state, command.bar, 0, command.row), bars) : state
    }
    case 'addBar': {
      const at = state.cursor.bar + 1
      return moveTo(insertBars(state, at, [restBar(beatsIn(state))]), at, 0)
    }
    case 'duplicateBar': {
      // The copy goes in front, so a tie into the bar and a tie out of it both stay where they were.
      const { bar } = state.cursor
      const { bars } = state.exercise
      const next = [...bars.slice(0, bar), ...untieLast([bars[bar]]), ...bars.slice(bar)]
      return { ...withBarsInserted(state, next, bar, 1), cursor: { ...state.cursor, bar: bar + 1 } }
    }
    case 'deleteBar': {
      if (command.bar !== undefined) return deleteBars(state, command.bar, command.bar)
      const { first, last } = selectedBars(state)
      return deleteBars(state, first, last)
    }
    case 'copyBars': {
      const { first, last } = selectedBars(state)
      const { bars, timeSignature } = state.exercise
      return { ...state, clipboard: { bars: bars.slice(first, last + 1), timeSignature } }
    }
    case 'pasteBars': {
      if (!state.clipboard) return state
      const { bar } = state.cursor
      const { bars, timeSignature } = state.exercise
      // Bars copied before a change of time signature are fitted to the one they now go in.
      const clip = fittedBars(state.clipboard.bars, state.clipboard.timeSignature, timeSignature)
      const next = [...untieLast(bars.slice(0, bar)), ...untieLast(clip), ...bars.slice(bar + clip.length)]
      return moveTo(withBars(state, next), bar, 0)
    }
    case 'move': {
      const { bar, beat } = state.cursor
      if (command.by === 'bar') return moveTo(state, bar + command.step, beat)
      const beats = beatsIn(state)
      const total = state.exercise.bars.length * beats
      const index = clamp(beatIndex(bar, beat, beats) + command.step, 0, total - 1)
      return moveTo(state, Math.floor(index / beats), index % beats)
    }
    case 'moveTo':
      return moveTo(state, command.bar, command.beat)
    case 'moveRow': {
      const { bar, beat, row } = state.cursor
      return moveTo(state, bar, beat, row === 'snare' ? 'kick' : 'snare')
    }
    case 'setTimeSignature': {
      const { timeSignature } = command
      if (timeSignature === state.exercise.timeSignature) return state
      const bars = fittedBars(state.exercise.bars, state.exercise.timeSignature, timeSignature)
      // The beats' indices across the exercise move, so the pending grid starts again.
      const practice = fittedPractice(state.exercise.practice, timeSignature)
      const exercise = { ...state.exercise, bars, timeSignature, practice }
      const changed = { ...state, exercise, pendingGrid: [] }
      return moveTo(changed, state.cursor.bar, state.cursor.beat)
    }
    case 'setExerciseSettings': {
      const exercise = { ...state.exercise, ...command.settings }
      return sameSettings(exercise, state.exercise) ? state : { ...state, exercise }
    }
    case 'fillPattern': {
      const moved = moveTo(state, command.bar, 0)
      const { bar } = moved.cursor
      // In compound time a pattern is laid on the eighths, the beat's only grid.
      const grid = meter(state.exercise.timeSignature).compound ? 'triplets' : command.grid
      const { exercise } = withPatternFill(state.exercise, bar, command.pattern, grid)
      // A triplet beat that reads the same on either grid stays on the triplet grid it was filled on.
      const beats = beatsOf(state, bar)
      const others = state.pendingGrid.filter((i) => !beats.includes(i))
      const views = beatViews(exercise.bars)[bar]
      const pending = grid === 'triplets' ? beats.filter((_, beat) => !views[beat].triplet) : []
      return { ...moved, exercise, pendingGrid: [...others, ...pending] }
    }
    case 'kicksInGaps': {
      // Every bar leaves the cursor where it was.
      const moved = command.bar === 'all' ? state : moveTo(state, command.bar, 0)
      const targets = command.bar === 'all' ?state.exercise.bars.map((_, bar) => bar) : [moved.cursor.bar]
      const bars = kicksInGaps(state.exercise.bars, targets.flatMap((bar) => beatsOf(state, bar)), tripletGrid(state))
      return bars === state.exercise.bars ? moved : withBars(moved, bars)
    }
    case 'setHand': {
      if (!state.noteSelection) return state
      const exercise = withHand(state.exercise, state.noteSelection, command.hand)
      return exercise === state.exercise ? state : withBars(state, exercise.bars)
    }
    case 'flipOverride': {
      const target = overrideTarget(state, command.note)
      // Hidden sticking keeps its overrides as they are, and a kick's K has none.
      if (target?.row !== 'snare' || target.shown === null) return state
      const hand = target.override ? undefined : mirrored(opposite(target.shown), state.exercise.leadHand)
      return withBars(state, withOverride(state.exercise.bars, target, hand))
    }
    case 'resetOverrides': {
      const { bars } = state.exercise
      if (overrideCount(state.exercise) === 0) return state
      const cleared = bars.map((bar) => ({
        ...bar,
        snare: bar.snare.map((item) => (item.kind === 'note' && item.override ? withoutOverride(item) : item)),
      }))
      return withBars(state, cleared)
    }
    case 'jump': {
      const last = state.exercise.bars.length - 1
      return command.to === 'start' ? moveTo(state, 0, 0) : moveTo(state, last, beatsIn(state) - 1)
    }
  }
}

function overrideTarget(state: KitEditorState, note: OverrideTarget): NoteSticking | undefined {
  return sticking(state.exercise).find((n) => n.noteId === note.id)
}

function selectBars(state: KitEditorState, step: number): KitEditorState {
  const { bar } = state.cursor
  return selectTo(state, { ...state.cursor, bar: clamp(bar + step, 0, state.exercise.bars.length - 1) })
}

/** Moves the cursor, taking the moving end of the bar selection (or a new one) along with it. */
function selectTo(state: KitEditorState, cursor: Cursor): KitEditorState {
  const { first, last } = selectedBars(state)
  const anchor = state.cursor.bar === first ? last : first
  const head = cursor.bar
  return { ...state, cursor, selection: { first: Math.min(anchor, head), last: Math.max(anchor, head) } }
}

/** The selection, or else the cursor bar. */
export function selectedBars(state: Pick<EditorState, 'cursor' | 'selection'>): BarSelection {
  const { bar } = state.cursor
  return state.selection ?? { first: bar, last: bar }
}

/**
 * Turns a beat into a rest in the given rows, which also takes the beat off the pending grid. A
 * rest over a rest is no change.
 */
function restBeat(state: KitEditorState, bar: number, beat: number, rows: readonly Row[]): KitEditorState {
  const pendingGrid = withPending(state.pendingGrid, beatIndex(bar, beat, beatsIn(state)), false)
  const regridded = pendingGrid.length === state.pendingGrid.length ? state : { ...state, pendingGrid }
  const view = editorBeatViews(state)[bar][beat]
  const bars = rows
    .filter((row) => view[row].hits.includes('x'))
    .reduce((bars, row) => setBeat(bars, row, bar, beat, REST_FIGURE.hits), state.exercise.bars)
  return bars === state.exercise.bars ? regridded : withBars(regridded, bars)
}

function withBars(state: KitEditorState, bars: Bar[]): KitEditorState {
  return { ...state, exercise: { ...state.exercise, bars } }
}

/** New bars with `count` bars inserted before bar `at`, and the loop range moved to match. */
function withBarsInserted(state: KitEditorState, bars: Bar[], at: number, count: number): KitEditorState {
  const loopRange = loopRangeAfterInsert(state.exercise.practice.loopRange, at, count)
  return { ...state, exercise: withLoopRange({ ...state.exercise, bars }, loopRange) }
}

/** Inserts bars before bar `at`; a tie into bar `at` no longer has that bar to run into. */
function insertBars(state: KitEditorState, at: number, inserted: Bar[]): KitEditorState {
  const { bars } = state.exercise
  const next = [...untieLast(bars.slice(0, at)), ...inserted, ...bars.slice(at)]
  return withBarsInserted(state, next, at, inserted.length)
}

/**
 * The bars with the last one's final note in each row no longer tied over, for when whatever
 * follows it changes: a tie must not run on into a bar that was never tied into.
 */
function untieLast(bars: Bar[]): Bar[] {
  const last = bars.at(-1)
  if (!last) return bars
  const untied = { snare: untie(last.snare), kick: untie(last.kick) }
  return untied.snare === last.snare && untied.kick === last.kick ? bars : [...bars.slice(0, -1), untied]
}

/** A row's items with the last one no longer tied over, as they were if it isn't. */
function untie(items: Item[]): Item[] {
  const item = items.at(-1)
  return item?.kind === 'note' && item.tiedToNext ? [...items.slice(0, -1), { ...item, tiedToNext: false }] : items
}

/** Deletes bars `first` to `last`; deleting every bar leaves one bar of rests. */
function deleteBars(state: KitEditorState, first: number, last: number): KitEditorState {
  const { bars } = state.exercise
  // A lone bar of rests is already what deleting it would leave.
  if (bars.length === 1 && ROWS.every((row) => bars[0][row].every((item) => item.kind === 'rest'))) return state
  const kept = [...untieLast(bars.slice(0, first)), ...bars.slice(last + 1)]
  const next = kept.length > 0 ? kept : [restBar(beatsIn(state))]
  const loopRange = loopRangeAfterDelete(state.exercise.practice.loopRange, first, last)
  const { bar, beat } = state.cursor
  const cursorBar = bar > last ? bar - (last - first + 1) : Math.min(bar, first)
  return moveTo({ ...state, exercise: withLoopRange({ ...state.exercise, bars: next }, loopRange) }, cursorBar, beat)
}

/** Puts the cursor on a beat, kept inside the exercise, in `row` or else the row it was in. */
function moveTo(state: KitEditorState, bar: number, beat: number, row = state.cursor.row): KitEditorState {
  const last = state.exercise.bars.length - 1
  return { ...state, cursor: { bar: clamp(bar, 0, last), beat: clamp(beat, 0, beatsIn(state) - 1), row } }
}

/**
 * The beats the editor reads on the triplet grid whatever their notes say: in compound time every
 * beat, its three eighths; otherwise the pending grid.
 */
function tripletGrid(state: KitEditorState): number[] {
  if (!meter(state.exercise.timeSignature).compound) return state.pendingGrid
  return Array.from({ length: state.exercise.bars.length * beatsIn(state) }, (_, index) => index)
}

/** How many beats each bar of the exercise has. */
const beatsIn = (state: KitEditorState) => meter(state.exercise.timeSignature).beats

/** A bar's beats, as indices across the exercise. */
const beatsOf = (state: KitEditorState, bar: number) =>
  Array.from({ length: beatsIn(state) }, (_, beat) => beatIndex(bar, beat, beatsIn(state)))

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

/** The keys that toggle a mark on the selected note. */
export const NOTE_MARK_KEYS: Readonly<Record<string, Mark>> = { a: 'accent', g: 'ghost', f: 'flam', d: 'drag', o: 'double', z: 'buzz' }

/**
 * The command a plain key gives with a note selected, or null to leave the key to the editor's
 * own: A, G, F, D, O and Z toggle a mark (a snare note's only), H cycles the hand (Auto, then the
 * other hand, then back), Delete and Backspace remove the note, ← and → select the struck note
 * before or after it, and ↑ and ↓ the one in the other row at the same place.
 */
export function noteKeyCommand(press: KeyPress, state: KitEditorState): EditCommand | null {
  const selection = state.noteSelection
  if (!selection || press.ctrlKey || press.shiftKey) return null
  const key = press.key.length === 1 ? press.key.toLowerCase() : press.key
  const mark = NOTE_MARK_KEYS[key]
  if (mark) return selection.row === 'snare' ? { type: 'toggleMark', mark, ...selection } : null
  if (key === 'h') {
    const hand = selectedNoteInfo(state)?.hand
    if (!hand) return null
    return { type: 'setHand', hand: hand.override ? 'auto' : hand.computed === 'R' ? 'L' : 'R' }
  }
  if (key === 'Delete' || key === 'Backspace') return { type: 'deleteNote' }
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    const notes = struckNotes(state)
    const here = notes.findIndex((note) => note.row === selection.row && note.bar === selection.bar && note.tick === tickOf(state, selection))
    const next = notes[here + (key === 'ArrowLeft' ? -1 : 1)]
    return { type: 'selectNote', at: next ? { row: next.row, bar: next.bar, beat: next.beat, position: next.position } : selection }
  }
  if (key === 'ArrowUp' || key === 'ArrowDown') {
    const row: Row = key === 'ArrowUp' ? 'snare' : 'kick'
    const tick = tickOf(state, selection)
    const note = struckNotes(state).find((n) => n.row === row && n.bar === selection.bar && n.tick === tick)
    return { type: 'selectNote', at: note ? { row, bar: note.bar, beat: note.beat, position: note.position } : selection }
  }
  return null
}

/** Every struck note of the exercise, in time order, a snare note before a kick at the same place. */
function struckNotes(state: KitEditorState) {
  return editorBeatViews(state).flatMap((beats, bar) =>
    beats.flatMap((view, beat) =>
      slotTicks(view.triplet).flatMap((offset, position) =>
        ROWS.flatMap((row) => (view[row].positions[position] === 'hit' ? [{ row, bar, beat, position, tick: beat * TICKS_PER_BEAT + offset }] : [])),
      ),
    ),
  )
}

/** Where a grid point falls in its bar, in ticks. */
function tickOf(state: KitEditorState, point: GridPoint): number {
  const view = editorBeatViews(state)[point.bar][point.beat]
  return point.beat * TICKS_PER_BEAT + slotTicks(view.triplet)[point.position]
}

const PLAIN_KEYS: Record<string, EditCommand> = {
  ArrowLeft: { type: 'move', by: 'beat', step: -1 },
  ArrowRight: { type: 'move', by: 'beat', step: 1 },
  ArrowUp: { type: 'move', by: 'bar', step: -1 },
  ArrowDown: { type: 'move', by: 'bar', step: 1 },
  Home: { type: 'jump', to: 'start' },
  End: { type: 'jump', to: 'end' },
  Backspace: { type: 'rest', stepBack: true },
  Delete: { type: 'rest', stepBack: false },
  Tab: { type: 'moveRow' },
}

const SHIFT_KEYS: Record<string, EditCommand> = {
  ArrowLeft: { type: 'selectBars', step: -1 },
  ArrowRight: { type: 'selectBars', step: 1 },
}

const CTRL_KEYS: Record<string, EditCommand> = {
  ArrowLeft: { type: 'move', by: 'bar', step: -1 },
  ArrowRight: { type: 'move', by: 'bar', step: 1 },
  Enter: { type: 'addBar' },
  d: { type: 'duplicateBar' },
  Backspace: { type: 'deleteBar' },
  c: { type: 'copyBars' },
  v: { type: 'pasteBars' },
  z: { type: 'undo' },
}

/**
 * The command a key press gives, or null if it gives none: the arrows, Home/End, Tab, Backspace,
 * Delete, Shift+←/→ and the Ctrl shortcuts. Notes are entered on the grid only (ADR 0009). Shift+Tab
 * gives none, so it moves the focus into the app's controls.
 */
export function commandForKey(press: KeyPress): EditCommand | null {
  if (press.altKey || press.metaKey) return null
  if (press.ctrlKey && press.shiftKey) return press.key.toLowerCase() === 'z' ? { type: 'redo' } : null
  if (press.ctrlKey) return CTRL_KEYS[press.key.length === 1 ? press.key.toLowerCase() : press.key] ?? null
  if (press.shiftKey && SHIFT_KEYS[press.key]) return SHIFT_KEYS[press.key]
  if (press.shiftKey && press.key === 'Tab') return null
  return PLAIN_KEYS[press.key] ?? null
}
