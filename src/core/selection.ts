// The selected note: the struck note the editor's inspector and keys act on (ADR 0020). A click
// selects the note struck at or held through a grid position, the arrow keys move the selection
// from note to note, and the selection follows its note through edits until the note goes.

import type { Bar, KitExercise, Hand, Mark, Row } from './model'
import { TICKS_PER_BEAT, barBeats, barTicks, noteId } from './model'
import type { BeatView, GridPoint } from './speller'
import { beatViews, placeItems, slotTicks, toggleMark } from './speller'
import { mirrored, sticking, withOverride } from './sticking'

/**
 * The selected note, by the grid position it is struck at: its row, bar, beat in the bar and
 * position on the beat's grid. Always a struck note's hit, never a position it is held through.
 */
export type NoteSelection = GridPoint

/** The arrow keys' moves: left and right along the row, up and down between the rows. */
export type SelectionMove = 'left' | 'right' | 'up' | 'down'

/** The selected note's Hand: Auto (the computed sticking), or a hand that overrides it. */
export type HandChoice = 'auto' | Hand

/** A struck note of one row: bar, start tick within the bar, and start tick across the exercise. */
interface Struck {
  bar: number
  start: number
  at: number
}

/**
 * The note struck at a grid position, or held through it (a tied continuation in a later beat or
 * bar among them), as its selection; null for an empty position or one off the grid.
 *
 * Positions are read on the grid the beat is written on. A beat on the editor's pending grid holds
 * nothing but a note on its downbeat, so it selects the same note on either grid.
 */
export function selectAt(exercise: KitExercise, point: GridPoint): NoteSelection | null {
  const { bars } = exercise
  const views = beatViews(bars)
  const state = views[point.bar]?.[point.beat]?.[point.row].positions[point.position]
  const tick = tickOf(views, point)
  if (!state || state === 'empty' || tick === undefined) return null
  const at = point.bar * ticksPerBar(bars) + tick
  const note = struckNotes(bars, point.row).filter((n) => n.at <= at).at(-1)
  return (note && selectionOf(views, point.row, note)) ?? null
}

/**
 * The selection moved by an arrow key. Left and right go to the previous or next note struck in the
 * row, position by position, skipping empty positions and holds and crossing into the bar before or
 * after; at either end of the exercise the selection stays. Down goes from the snare row to the kick
 * row and up back: to the note struck at or held through the same position there, or else the
 * nearest note struck in that bar (the earlier of two as near); with none, the selection stays.
 * Where the selection doesn't move, the same selection is returned.
 */
export function moveSelection(exercise: KitExercise, selection: NoteSelection, direction: SelectionMove): NoteSelection {
  const { bars } = exercise
  const views = beatViews(bars)
  const tick = tickOf(views, selection)
  if (tick === undefined) return selection
  const barLength = ticksPerBar(bars)
  const at = selection.bar * barLength + tick
  if (direction === 'left' || direction === 'right') {
    const notes = struckNotes(bars, selection.row)
    const next = direction === 'right' ? notes.find((n) => n.at > at) : notes.filter((n) => n.at < at).at(-1)
    return (next && selectionOf(views, selection.row, next)) ?? selection
  }
  const row: Row = direction === 'down' ? 'kick' : 'snare'
  if (row === selection.row) return selection
  const there = selectAt(exercise, { ...selection, row })
  if (there) return there
  const nearest = struckNotes(bars, row)
    .filter((n) => n.bar === selection.bar)
    .reduce<Struck | undefined>((best, n) => (!best || Math.abs(n.at - at) < Math.abs(best.at - at) ? n : best), undefined)
  return (nearest && selectionOf(views, row, nearest)) ?? selection
}

/**
 * The selection once an edit has turned `before` into `after`. It follows its note, found by where
 * it is struck: through a change to its hold, or a grid switch that keeps it (a note on the
 * downbeat), its grid position is read again on its beat's grid. It is cleared (null) when its note
 * is no longer struck there: deleted, or cleared by a grid switch. An unmoved selection is returned
 * as it was.
 */
export function selectionAfterEdit(before: KitExercise, after: KitExercise, selection: NoteSelection | null): NoteSelection | null {
  if (!selection) return null
  const start = tickOf(beatViews(before.bars), selection)
  if (start === undefined || !isStruckAt(before.bars, selection.row, selection.bar, start)) return null
  if (!isStruckAt(after.bars, selection.row, selection.bar, start)) return null
  const moved = selectionOf(beatViews(after.bars), selection.row, { bar: selection.bar, start, at: 0 })
  if (!moved) return null
  return moved.beat === selection.beat && moved.position === selection.position ? selection : moved
}

/**
 * The exercise with a note mark toggled on the selected note, as the tool palette's tap did: a mark
 * it already has comes off, and one sharing its field (an accent and a ghost, a flam and a drag, a
 * double and a buzz) replaces the other. Marks are for struck snare notes only, so on a kick, or a
 * selection that isn't a struck note, the same exercise is returned.
 */
export function withMark(exercise: KitExercise, selection: NoteSelection, mark: Mark): KitExercise {
  if (selection.row !== 'snare' || !struckSelection(exercise, selection)) return exercise
  const { row, bar, beat, position } = selection
  const bars = toggleMark(exercise.bars, row, bar, beat, position, mark)
  return bars === exercise.bars ? exercise : { ...exercise, bars }
}

/**
 * The exercise with the selected note's Hand set: Auto clears its sticking override, and a hand
 * sets one, unless it is the hand the sticking gives the note anyway, which clears it too (an
 * override is always the other hand from the computed one). The hand is as shown under the Lead
 * hand; it is stored as for a right lead, so under Lead hand L it is mirrored (ADR 0018).
 *
 * Only a struck snare note carries an override, and hidden sticking keeps its overrides as they are,
 * so on a kick, a selection that isn't a struck note, or with sticking off, the same exercise is
 * returned, as it is when the note's hand is already that one.
 */
export function withHand(exercise: KitExercise, selection: NoteSelection, hand: HandChoice): KitExercise {
  const start = selection.row === 'snare' ? struckSelection(exercise, selection) : undefined
  if (start === undefined) return exercise
  const id = noteId('snare', selection.bar, start)
  const target = sticking(exercise).find((n) => n.noteId === id)
  if (target?.row !== 'snare' || target.computed === null) return exercise
  const override = hand === 'auto' || hand === target.computed ? undefined : hand
  if (override === target.override) return exercise
  const stored = override && mirrored(override, exercise.leadHand)
  return { ...exercise, bars: withOverride(exercise.bars, { bar: selection.bar, start }, stored) }
}

/** How long each bar lasts, in ticks. */
const ticksPerBar = (bars: readonly Bar[]) => barTicks(barBeats(bars))

/** The tick within its bar of a grid position, on its beat's grid; undefined off the grid. */
function tickOf(views: readonly BeatView[][], { bar, beat, position }: GridPoint): number | undefined {
  const view = views[bar]?.[beat]
  const offset = view && slotTicks(view.triplet)[position]
  return offset === undefined ? undefined : beat * TICKS_PER_BEAT + offset
}

/** The selection of a note struck at `start` in `bar`, on its beat's grid; undefined off it. */
function selectionOf(views: readonly BeatView[][], row: Row, { bar, start }: Struck): NoteSelection | undefined {
  const beat = Math.floor(start / TICKS_PER_BEAT)
  const view = views[bar]?.[beat]
  const position = view ? slotTicks(view.triplet).indexOf(start % TICKS_PER_BEAT) : -1
  return position < 0 ? undefined : { row, bar, beat, position }
}

/** One row's struck notes, in order; tied continuations aren't struck. */
function struckNotes(bars: readonly Bar[], row: Row): Struck[] {
  const length = ticksPerBar(bars)
  return placeItems(bars, row).flatMap((p) =>
    p.item.kind === 'note' && !p.continuation ? [{ bar: p.bar, start: p.start, at: p.bar * length + p.start }] : [],
  )
}

/** Whether a note is struck in a row at a tick of a bar. */
function isStruckAt(bars: readonly Bar[], row: Row, bar: number, start: number): boolean {
  return struckNotes(bars, row).some((n) => n.bar === bar && n.start === start)
}

/** The start tick of the note struck at the selection, or undefined where none is. */
function struckSelection(exercise: KitExercise, selection: NoteSelection): number | undefined {
  const start = tickOf(beatViews(exercise.bars), selection)
  return start !== undefined && isStruckAt(exercise.bars, selection.row, selection.bar, start) ? start : undefined
}
