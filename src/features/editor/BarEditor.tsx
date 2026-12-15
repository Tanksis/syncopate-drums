import type { PointerEvent } from 'react'
import { useState } from 'react'
import { useAppStore } from '@/app/store'
import { Button } from '@/components/Button'
import { keepFocus } from '@/components/keepFocus'
import type { MenuItem } from '@/components/Menu'
import { Menu } from '@/components/Menu'
import { Segmented } from '@/components/Segmented'
import type { BeatView, EditCommand, EditorState, Mark, PatternGrid, PositionState, Row } from '@/core'
import { ROWS, TICKS_PER_BEAT, canTieOverBarline, editorBeatViews, marksAt, meter, noteId, parsePattern, slotTicks, sticking } from '@/core'
import { MARK_GLYPH, samePoint, useGridPress } from './useGridPress'

/** The rows' heights, shared by the label column and every beat, so they line up. */
const ROW_CLASS = { head: 'h-7', cells: 'h-10', counts: 'h-4', hands: 'h-5' } as const

const ROW_NAME: Record<Row, string> = { snare: 'Snare', kick: 'Kick' }

/** What each grid position of a beat is counted as: 1 e & a, 1 trip let, or in compound time's eighths 1 la li. */
const countLabels = (beat: number, triplet: boolean, compound: boolean) =>
  compound ? [`${beat + 1}`, 'la', 'li'] : triplet ? [`${beat + 1}`, 'trip', 'let'] : [`${beat + 1}`, 'e', '&', 'a']

/**
 * The bar editor, under the sheet while editing (ADR 0020): the cursor's bar, as a label column
 * (Snare, Kick, Hands) and a column per beat. A beat shows its number and its grid as a small
 * menu, the snare row's positions, the position names (1 e & a), the kick row's, and the hands
 * printed under the hits. Clicking an empty position, or one a note is held through, adds a hit and
 * selects it; clicking a hit selects it, ringed in the selection blue, and clicking the ringed hit
 * removes it; dragging a note right sets its hold. Over it, a toolbar with the bar's sticking pattern box, Fill bar, and
 * Kicks in the gaps.
 */
export function BarEditor() {
  const editor = useAppStore((s) => s.editor)
  const dispatch = useAppStore((s) => s.dispatch)
  const { shown, handlers } = useGridPress(
    editor,
    (point) => dispatch({ type: 'pickNote', ...point }),
    (from) => dispatch({ type: 'selectNote', at: from }),
  )
  const bar = editor.cursor.bar
  const beats = editorBeatViews(shown)[bar] ?? []
  const { compound } = meter(editor.exercise.timeSignature)
  // The hand printed under each struck note, by its id: R or L for the hands, K for a kick no hand plays with.
  const hands = new Map(sticking(shown.exercise).flatMap((n) => (n.shown ? [[n.noteId, n.shown] as const] : [])))

  return (
    <div className="flex flex-col gap-2">
      <BarToolbar bar={bar} compound={compound} />
      <div aria-label={`Bar ${bar + 1}`} data-grid className="flex gap-4 rounded-lg border border-line bg-card px-3 py-2">
        <div aria-hidden className="flex shrink-0 flex-col gap-1 text-xs text-mute">
          <span className={ROW_CLASS.head} />
          <span className={`${ROW_CLASS.cells} flex items-center`}>{ROW_NAME.snare}</span>
          <span className={ROW_CLASS.counts} />
          <span className={`${ROW_CLASS.cells} flex items-center`}>{ROW_NAME.kick}</span>
          <span className={`${ROW_CLASS.hands} flex items-center`}>Hands</span>
        </div>
        {beats.map((view, beat) => (
          <div key={beat} data-beat-box data-bar={bar} data-beat={beat} aria-label={`Beat ${beat + 1}`} className="flex min-w-0 flex-1 flex-col gap-1">
            <div className={`${ROW_CLASS.head} flex items-center gap-2`}>
              <span className="text-sm font-bold text-ink">Beat {beat + 1}</span>
              <Menu
                label={`Beat ${beat + 1}: ${compound ? 'eighths' : view.triplet ? 'triplets' : '16ths'}`}
                icon={<span className="text-xs text-mute">{compound ? '8ths' : view.triplet ? 'Triplets' : '16ths'} ▾</span>}
                align="left"
                buttonClassName="flex h-6 cursor-pointer items-center rounded border-0 bg-transparent px-1.5 hover:bg-hover"
                items={beatMenu(editor, bar, beat, view, compound, dispatch)}
              />
            </div>
            {ROWS.map((row, r) => (
              <div key={row} className="contents">
                <div role="group" aria-label={`Beat ${beat + 1}, ${row}`} className={`${ROW_CLASS.cells} flex gap-1`}>
                  {view[row].positions.map((position, i) => {
                    const point = { row, bar, beat, position: i }
                    return (
                      <Cell
                        key={i}
                        row={row}
                        label={`Bar ${bar + 1}, beat ${beat + 1}, ${row} position ${i + 1}: ${position}`}
                        position={position}
                        holdsOn={holdsOn(beats, beat, row, i, editorBeatViews(shown)[bar + 1]?.[0])}
                        selected={samePoint(editor.noteSelection, point)}
                        marks={marksAt(shown, point)}
                        {...handlers(point, position)}
                      />
                    )
                  })}
                </div>
                {r === 0 && (
                  <div aria-hidden className={`${ROW_CLASS.counts} flex gap-1`}>
                    {countLabels(beat, view.triplet, compound).map((label, i) => (
                      <span key={i} className={`flex-1 text-center font-mono text-[11px] leading-4 ${i === 0 ? 'font-bold text-ink' : 'text-mute'}`}>
                        {label}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <div aria-hidden className={`${ROW_CLASS.hands} flex gap-1`}>
              {slotTicks(view.triplet).map((offset, i) => {
                const tick = beat * TICKS_PER_BEAT + offset
                const hand = hands.get(noteId('snare', bar, tick)) ?? hands.get(noteId('kick', bar, tick))
                return (
                  <span key={i} className={`flex-1 text-center font-mono text-xs font-semibold ${hand === 'K' ? 'text-kick' : 'text-ink'}`}>
                    {hand ?? ''}
                  </span>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Whether the note sounding at a position still sounds at the next one, in this beat or the next. */
function holdsOn(beats: readonly BeatView[], beat: number, row: Row, i: number, nextBarFirst: BeatView | undefined): boolean {
  const positions = beats[beat][row].positions
  if (i < positions.length - 1) return positions[i + 1] === 'hold'
  const next = beat < beats.length - 1 ? beats[beat + 1] : nextBarFirst
  return next?.[row].positions[0] === 'hold'
}

/** A beat's grid menu: the grids (none in compound time), a rest in both rows, and on a bar's first beat a tie over the barline. */
function beatMenu(
  editor: EditorState,
  bar: number,
  beat: number,
  view: BeatView,
  compound: boolean,
  dispatch: (command: EditCommand) => void,
): MenuItem[] {
  const grid = (triplet: boolean, label: string): MenuItem => ({
    label,
    checked: view.triplet === triplet,
    onSelect: () => view.triplet !== triplet && dispatch({ type: 'setBeatGrid', bar, beat, triplet }),
  })
  const ties = beat === 0 ? ROWS.filter((row) => canTieOverBarline(editor, bar, row)) : []
  return [
    ...(compound ? [] : [grid(false, '16ths'), grid(true, 'Triplets')]),
    { label: 'Rest the beat', onSelect: () => dispatch({ type: 'restBeat', bar, beat }) },
    ...ties.map((row) => ({
      label: `Tie ${ROW_NAME[row].toLowerCase()} over the barline`,
      checked: view[row].tiedInto,
      onSelect: () => dispatch({ type: 'tieOverBarline', bar, row }),
    })),
  ]
}

const GRIDS = [
  { value: 'sixteenths' as const, label: '16ths' },
  { value: 'triplets' as const, label: 'Triplets' },
]

/**
 * Over the grid: the bar's number, a sticking pattern box (R, L, K and . for a rest) with its grid
 * and Fill bar, which writes the pattern across the bar, and Kicks in the gaps.
 */
function BarToolbar({ bar, compound }: { bar: number; compound: boolean }) {
  const dispatch = useAppStore((s) => s.dispatch)
  const [text, setText] = useState('')
  const [chosenGrid, setGrid] = useState<PatternGrid>('sixteenths')
  // Compound time's beats are three eighths: the triplet grid.
  const grid = compound ? 'triplets' : chosenGrid
  const parsed = parsePattern(text)
  const error = 'error' in parsed && text.trim() !== '' ? parsed.error : undefined
  const fill = () => {
    if ('steps' in parsed) dispatch({ type: 'fillPattern', bar, pattern: parsed.steps, grid })
  }
  return (
    <div role="toolbar" aria-label="Bar tools" className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-semibold text-ink">Bar {bar + 1}</span>
      <span aria-hidden className="h-5 w-px bg-line" />
      <input
        aria-label="Sticking pattern"
        title={error ?? 'A sticking pattern: R, L, K, and . for a rest. Enter fills the bar.'}
        aria-invalid={error !== undefined}
        value={text}
        placeholder="RLRK"
        autoComplete="off"
        spellCheck={false}
        onChange={(e) => setText(e.currentTarget.value)}
        onKeyDown={(e) => e.key === 'Enter' && fill()}
        className="h-8 w-36 rounded-md border border-edge bg-bg px-2 font-mono text-sm tracking-widest uppercase outline-none focus:border-accent aria-invalid:border-danger"
      />
      {!compound && <Segmented label="Pattern grid" small options={GRIDS} value={grid} onChange={setGrid} />}
      <Button size="sm" disabled={!('steps' in parsed)} onClick={fill} title={`Fill bar ${bar + 1} with the pattern`}>
        Fill bar
      </Button>
      <Button size="sm" onClick={() => dispatch({ type: 'kicksInGaps', bar })} title="Put a kick wherever neither row strikes, in this bar">
        Kicks in the gaps
      </Button>
    </div>
  )
}

/**
 * One grid position: the hit's disc in its stroke's colour, a ghost hit on hover where none is struck, the
 * hold bar where the note sounds on, a › grip where its hold can be dragged on, the marks in small
 * print, and a ring in the selection blue when its note is selected.
 */
function Cell({
  row,
  label,
  position,
  holdsOn,
  selected,
  marks,
  ...pointer
}: {
  row: Row
  label: string
  position: PositionState
  holdsOn: boolean
  selected: boolean
  marks: Mark[]
  onPointerDown: (e: PointerEvent<HTMLElement>) => void
  onPointerMove: (e: PointerEvent<HTMLElement>) => void
  onPointerUp: (e: PointerEvent<HTMLElement>) => void
  onPointerCancel: () => void
}) {
  const sounding = position !== 'empty'
  const stroke = row === 'snare' ? 'bg-snare' : 'bg-kick'
  const holdLine = `pointer-events-none absolute top-1/2 h-1.5 -translate-y-1/2 ${stroke} opacity-70`
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      data-position
      data-row={row}
      tabIndex={-1}
      // Keep focus off the cell, and take it from any control that had it (the pattern box, Fill
      // bar), so the editor's keys and the selected note's go to the editor.
      onMouseDown={(e) => {
        keepFocus(e)
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      }}
      {...pointer}
      onContextMenu={(e) => e.preventDefault()}
      className={`group/cell relative flex min-w-0 flex-1 cursor-pointer touch-none items-center justify-center rounded border bg-bg select-none hover:border-accent ${
        selected ? 'border-selection ring-2 ring-selection' : 'border-edge'
      }`}
    >
      {position === 'hold' && <span className={`${holdLine} right-1/2 -left-[3px]`} />}
      {sounding && holdsOn && <span className={`${holdLine} left-1/2 -right-[3px]`} />}
      {position === 'hit' ? (
        <span className={`relative size-4 rounded-full ${stroke}`} />
      ) : (
        <span className={`relative size-4 rounded-full ${stroke} opacity-0 group-hover/cell:opacity-25`} />
      )}
      {sounding && !holdsOn && (
        <span aria-hidden className="pointer-events-none absolute right-0.5 text-sm/none font-bold text-mute group-hover/cell:text-accent">
          ›
        </span>
      )}
      {marks.length > 0 && (
        <span aria-hidden className="pointer-events-none absolute top-0 left-1 font-mono text-[11px]/none font-bold text-ink">
          {marks.map((mark) => MARK_GLYPH[mark]).join('')}
        </span>
      )}
    </button>
  )
}
