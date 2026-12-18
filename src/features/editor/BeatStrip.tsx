import type { PointerEvent } from 'react'
import { kitEditor, useAppStore } from '@/app/store'
import type { PhoneOrientation } from '@/app/useMediaQuery'
import { keepFocus } from '@/components/keepFocus'
import type { MenuItem } from '@/components/Menu'
import { Menu } from '@/components/Menu'
import { ChevronIcon } from '@/components/icons'
import type { BeatView, EditCommand, KitEditorState, Mark, PositionState, Row, RowView } from '@/core'
import { countLabels, ROWS, canTieOverBarline, editorBeatViews, isBuiltIn, marksAt, meter, squareAt } from '@/core'
import { useHeardTick } from '@/features/playback/useHeardTick'
import { MARK_GLYPH, useGridPress } from './useGridPress'

/** How each row is named and coloured: the kick row in its own colour, apart from the snare row's ink. */
const ROW_LOOK: Record<Row, { name: string; disc: string; hold: string }> = {
  snare: { name: 'Snare', disc: 'bg-ink', hold: 'bg-ink/70' },
  kick: { name: 'Kick', disc: 'bg-kick', hold: 'bg-kick/80' },
}

/**
 * The phone's beats of one bar (the desktop has the bar editor), the cursor's, so it stays the same height however long the
 * exercise is: a tray for each beat on the phone's ground (ADR 0023), two to a row held upright and all in one sideways, packed
 * tight so every position is at least 38 px across on a 360 px phone held upright. The cells are 44 px tall, or 40 on a short screen, sideways among them. A tray shows the snare row's grid positions as big cells
 * (a hit, a hold bar for a note still sounding, or a ghost hit on hover), their count labels, and the kick row's cells under
 * them. A tray has one control, its grid, whose menu (not on a built-in exercise) also rests the beat or ties a bar's first beat
 * over the barline. Tapping an empty or held cell adds a hit and selects it, tapping a hit selects it (its options are in the
 * `NoteStrip`), tapping the selected note, which is ringed, removes it, and tapping elsewhere on a tray lets it go. Pressing on
 * a note and dragging sets where its hold ends, on into later beats of the bar. A marked cell shows its marks in small print.
 * While the bar plays, the squares being heard light up in both rows. `bar` draws another bar than the cursor's, for the swipe
 * from one bar to the next (`BarPager`).
 */
export function BeatStrip({ phone, bar }: { phone: PhoneOrientation; bar?: number }) {
  const editor = useAppStore(kitEditor)
  const { cursor } = editor
  const dispatch = useAppStore((s) => s.dispatch)
  const builtIn = useAppStore((s) => isBuiltIn(s.editor.exercise.id))
  const { compound } = meter(editor.exercise.timeSignature)
  const { shown, handlers } = useGridPress(
    editor,
    (point) => dispatch({ type: 'pickNote', ...point }),
    (from) => dispatch({ type: 'selectNote', at: from }),
  )
  const views = editorBeatViews(shown)
  const picked = editor.noteSelection
  const b = bar ?? cursor.bar
  const heardTick = useHeardTick(b)
  const heard = heardTick === null ? null : squareAt(shown, b, heardTick)

  /** The beat after this one, if any, to run a hold bar on into it. */
  const nextBeat = (b: number, beat: number): BeatView | undefined =>
    beat < views[b].length - 1 ? views[b][beat + 1] : views[b + 1]?.[0]

  /** One row of a tray's cells, its ⌒ mark at the start when the beat is tied into. */
  const rowCells = (row: Row, view: RowView, b: number, beat: number) => {
    const tiedOn = nextBeat(b, beat)?.[row].positions[0] === 'hold'
    return (
      <div
        aria-label={`${ROW_LOOK[row].name} row`}
        aria-current={(cursor.bar === b && cursor.beat === beat && cursor.row === row) || undefined}
        title={[view.tiedInto && 'tied into', view.cutShort && 'cut short'].filter(Boolean).join(', ') || undefined}
        className="relative flex gap-0.5"
      >
        {view.tiedInto && <span className="absolute -top-3 -left-3.5 text-base text-accent">⌒</span>}
        {view.positions.map((position, i) => (
          <Cell
            key={i}
            row={row}
            label={`Bar ${b + 1}, beat ${beat + 1}, ${row} position ${i + 1}: ${position}`}
            position={position}
            holdsOn={i < view.positions.length - 1 ? view.positions[i + 1] === 'hold' : tiedOn}
            first={i === 0}
            last={i === view.positions.length - 1}
            {...handlers({ row, bar: b, beat, position: i }, position)}
            selected={picked !== null && picked.row === row && picked.bar === b && picked.beat === beat && picked.position === i}
            heard={heard !== null && heard.beat === beat && heard.position === i}
            marks={marksAt(shown, { row, bar: b, beat, position: i })}
          />
        ))}
      </div>
    )
  }

  const beats = views[b]
  // A bar sliding away can be deleted before it's gone.
  if (!beats) return null
  return (
    // The bar has no box: the bar numbers show its selection.
    <div aria-label="Beat strip" data-grid>
      <div aria-label={`Bar ${b + 1}`} className={`grid gap-2 ${phone === 'landscape' ? 'grid-cols-4' : 'grid-cols-2'}`}>
        {beats.map((view, beat) => {
          const switchGrid = () => dispatch({ type: 'setBeatGrid', bar: b, beat, triplet: !view.triplet })
          return (
            <div
              key={beat}
              aria-label={`Bar ${b + 1}, beat ${beat + 1}`}
              data-beat-box
              data-bar={b}
              data-beat={beat}
              aria-current={(cursor.bar === b && cursor.beat === beat) || undefined}
              onClick={() => {
                dispatch({ type: 'moveTo', bar: b, beat })
                dispatch({ type: 'selectNote', at: null })
              }}
              className="relative flex min-w-0 flex-col gap-0.5 rounded-lg bg-soft p-1 pt-0"
            >
              <div className="flex h-7 items-center gap-1.5 pl-1.5">
                {/* The tray's click, for the keyboard and a screen reader. */}
                <button
                  type="button"
                  aria-label={`Go to beat ${beat + 1}`}
                  onMouseDown={keepFocus}
                  className="h-7 flex-1 cursor-pointer rounded border-0 bg-transparent p-0 text-left font-mono text-[15px]/none font-semibold text-ink focus-visible:-outline-offset-2"
                >
                  {beat + 1}
                </button>
                {!builtIn && (
                  <Menu
                    label={`Bar ${b + 1}, beat ${beat + 1} menu`}
                    large
                    buttonClassName={gridButtonClass}
                    icon={
                      <>
                        {compound ? 'Beat' : view.triplet ? 'Triplets' : '16ths'}
                        <ChevronIcon />
                      </>
                    }
                    items={beatMenu(editor, b, beat, view, compound ? null : switchGrid, dispatch)}
                  />
                )}
              </div>
              {rowCells('snare', view.snare, b, beat)}
              <div aria-hidden className="flex gap-0.5">
                {countLabels(beat, view.triplet, compound).map((label, i) => (
                  <span key={i} className={`flex-1 text-center font-mono text-[11px] ${i === 0 ? 'font-bold text-ink' : 'text-mute'}`}>
                    {label}
                  </span>
                ))}
              </div>
              {rowCells('kick', view.kick, b, beat)}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** A tray's one control: its grid's name, in small print, reaching over the tray's top edge for a finger. */
const gridButtonClass =
  'relative flex h-7 cursor-pointer touch-manipulation items-center gap-0.5 rounded-md border-0 bg-transparent pr-1 pl-3 text-xs text-mute before:absolute before:inset-x-0 before:-top-2 before:bottom-0 active:bg-hover [&_svg]:size-3.5'

/**
 * A tray's menu: the two grids, the beat's ticked (none in compound time), a rest in both rows, and, on a bar's first beat, a
 * tie over the barline for each row the core offers one in, ticked when tied.
 */
function beatMenu(
  editor: KitEditorState,
  bar: number,
  beat: number,
  view: BeatView,
  switchGrid: (() => void) | null,
  dispatch: (command: EditCommand) => void,
): MenuItem[] {
  const ties = beat === 0 ? ROWS.filter((row) => canTieOverBarline(editor, bar, row)) : []
  const grids = !switchGrid
    ? []
    : [
        { label: '16ths', checked: !view.triplet, onSelect: () => view.triplet && switchGrid() },
        { label: 'Triplets', checked: view.triplet, onSelect: () => !view.triplet && switchGrid() },
      ]
  return [
    ...grids,
    { label: 'Rest the beat', onSelect: () => dispatch({ type: 'restBeat', bar, beat }) },
    ...ties.map((row) => ({
      label: `Tie ${ROW_LOOK[row].name.toLowerCase()} over the barline`,
      checked: view[row].tiedInto,
      onSelect: () => dispatch({ type: 'tieOverBarline', bar, row }),
    })),
  ]
}

/**
 * One grid position, a big cell, 2 px from the next: a hit's disc, a ghost hit on hover when empty, and the hold bar running in
 * from the left where the note sounds on here and out to the right where it sounds on after. At the tray's edges the bar runs
 * on across the gap to meet the next tray's. Where a note stops sounding, a › grip on the cell's right edge shows that its hold
 * can be dragged on.
 */
function Cell({
  row,
  label,
  position,
  holdsOn,
  first,
  last,
  selected,
  heard,
  marks,
  ...pointer
}: {
  /** The kick row's hits are drawn in its own colour. */
  row: Row
  label: string
  position: PositionState
  /** The note here (struck or held) still sounds at the next position, so the bar runs on. */
  holdsOn: boolean
  /** The beat's first or last cell, whose bar runs on across the tray's edge. */
  first: boolean
  last: boolean
  /** The selected note, ringed. */
  selected: boolean
  /** Being heard as the bar plays. */
  heard: boolean
  /** The marks on the note struck here, shown in small print. */
  marks: Mark[]
  /** A press here is a click on release, or a drag of the note's hold once it moves. */
  onPointerDown: (e: PointerEvent<HTMLElement>) => void
  onPointerMove: (e: PointerEvent<HTMLElement>) => void
  onPointerUp: (e: PointerEvent<HTMLElement>) => void
  onPointerCancel: () => void
  onLostPointerCapture: () => void
}) {
  const sounding = position !== 'empty'
  // To the middle of the 2px gap between cells, or across the tray's padding and border to the middle of the gap between trays.
  const holdLine = `pointer-events-none absolute top-1/2 h-1.5 -translate-y-1/2 ${ROW_LOOK[row].hold}`
  const disc = `relative size-4 rounded-full ${ROW_LOOK[row].disc}`
  return (
    <button
      type="button"
      aria-label={label}
      data-position
      data-row={row}
      data-selected={selected || undefined}
      // A drag from a note sets its hold, where one from an empty square moves the phone's bar or sheet.
      data-no-pull={sounding || undefined}
      tabIndex={-1}
      // Keep focus off the cell, so Space and Enter go to the editor rather than clicking it.
      onMouseDown={keepFocus}
      {...pointer}
      // The press handles the click; the tray's own click (moving the cursor) must not follow.
      onClick={(e) => e.stopPropagation()}
      // A press is the strip's own: no context menu, callout or text selection on top of it.
      onContextMenu={(e) => e.preventDefault()}
      // At least 44 px tall for a finger, or 40 on a short screen.
      className={`group/cell relative flex h-11 min-w-0 flex-1 cursor-pointer touch-none items-center justify-center rounded border select-none [-webkit-touch-callout:none] hover:border-accent [@media(max-height:700px)]:h-10 ${
        selected ? 'border-selection ring-2 ring-selection' : heard ? 'border-accent' : 'border-edge'
      } ${heard ? 'bg-accent-tint' : selected ? 'bg-select' : 'bg-bg'}`}
    >
      {position === 'hold' && <span className={`${holdLine} right-1/2 ${first ? '-left-[9px]' : '-left-[2px]'}`} />}
      {sounding && holdsOn && <span className={`${holdLine} left-1/2 ${last ? '-right-[9px]' : '-right-[2px]'}`} />}
      {position === 'hit' ? (
        <span className={`${disc} group-hover/cell:bg-accent`} />
      ) : position === 'empty' ? (
        <span className={`${disc} opacity-0 group-hover/cell:opacity-25`} />
      ) : null}
      {sounding && !holdsOn && (
        <span aria-hidden className="pointer-events-none absolute right-0.5 text-sm/none font-bold text-mute group-hover/cell:text-accent">
          ›
        </span>
      )}
      {marks.length > 0 && (
        <span aria-hidden data-marks className="pointer-events-none absolute top-0 left-1 font-mono text-[11px]/none font-bold text-accent">
          {marks.map((mark) => MARK_GLYPH[mark]).join('')}
        </span>
      )}
    </button>
  )
}
