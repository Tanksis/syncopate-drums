import type { PointerEvent } from 'react'
import { kitEditor, useAppStore } from '@/app/store'
import type { PhoneOrientation } from '@/app/useMediaQuery'
import { keepFocus } from '@/components/keepFocus'
import { Button } from '@/components/Button'
import type { MenuItem } from '@/components/Menu'
import { Menu } from '@/components/Menu'
import { Segmented } from '@/components/Segmented'
import { ChevronIcon, TrashIcon } from '@/components/icons'
import type { BeatView, EditCommand, KitEditorState, Mark, PositionState, Row, RowView } from '@/core'
import { countLabels, ROWS, canTieOverBarline, editorBeatViews, inLoopRange, isBuiltIn, marksAt, meter, squareAt } from '@/core'
import { useHeardTick } from '@/features/playback/useHeardTick'
import { MARK_GLYPH, useGridPress } from './useGridPress'

/** How each row is named and coloured: the kick row in its own colour, apart from the snare row's ink. */
const ROW_LOOK: Record<Row, { name: string; disc: string; hold: string }> = {
  snare: { name: 'Snare', disc: 'bg-ink', hold: 'bg-ink/70' },
  kick: { name: 'Kick', disc: 'bg-kick', hold: 'bg-kick/80' },
}

/**
 * The phone's bar of beat cards (the desktop has the bar editor): one bar at a time, the cursor's,
 * so it stays the same height however long the exercise is. A card shows the snare row's grid
 * positions as big cells (a hit, a hold bar for a note still sounding, or a ghost hit on hover),
 * their count labels, and the kick row's cells under them. Tapping a cell turns a hit on or off;
 * pressing on a note and dragging sets where its hold ends, on into later beats of the bar. A marked
 * cell shows its marks in small print. Tapping elsewhere on a card moves the cursor to it. A card's
 * 16ths | trip switch puts it on the sixteenth or the triplet grid, and its ⋯ menu (not on a
 * built-in exercise) switches the grid, rests the beat, or ties a bar's first beat over the
 * barline. Turned sideways, all four sit in one row, and tapping a cell turns a hit on or off.
 * Held upright (`portrait`, ADR 0020) the beats are four trays on the phone's ground, two to a row, packed tight so
 * every position is at least 38 px across on a 360 px phone. A card has one control, its grid, whose menu
 * has the rest of the ⋯ menu too. Tapping an empty or held cell adds a hit and selects it, tapping a hit
 * selects it (its options are in the `NoteStrip`), tapping the selected note, which is ringed, removes it, and
 * tapping elsewhere on a card lets it go. While the bar plays, the squares being heard light up in both rows. `bar` draws another bar than the cursor's, for the swipe from one bar to the next (`BarPager`).
 */
export function BeatStrip({ phone, bar }: { phone?: PhoneOrientation; bar?: number }) {
  const editor = useAppStore(kitEditor)
  const { cursor, selection } = editor
  const { loopRange } = editor.exercise.practice
  const dispatch = useAppStore((s) => s.dispatch)
  const builtIn = useAppStore((s) => isBuiltIn(s.editor.exercise.id))
  const { compound } = meter(editor.exercise.timeSignature)
  const portrait = phone === 'portrait'
  const { shown, handlers } = useGridPress(
    editor,
    (point) => dispatch(portrait ? { type: 'pickNote', ...point } : { type: 'toggleGridPosition', ...point }),
    portrait ? (from) => dispatch({ type: 'selectNote', at: from }) : undefined,
  )
  const views = editorBeatViews(shown)
  const picked = portrait ? editor.noteSelection : null
  const b = bar ?? cursor.bar
  const heardTick = useHeardTick(b)
  const heard = heardTick === null ? null : squareAt(shown, b, heardTick)

  /** The beat after this one, if any, to run a hold bar on into it. */
  const nextBeat = (b: number, beat: number): BeatView | undefined =>
    beat < views[b].length - 1 ? views[b][beat + 1] : views[b + 1]?.[0]

  /**
   * One row of a card's cells, its ⌒ mark at the start when the beat is tied into, and a bar beside
   * it when the cursor is in it.
   */
  const rowCells = (row: Row, view: RowView, b: number, beat: number) => {
    const tiedOn = nextBeat(b, beat)?.[row].positions[0] === 'hold'
    const cursorHere = cursor.bar === b && cursor.beat === beat && cursor.row === row
    return (
      <div
        aria-label={`${ROW_LOOK[row].name} row`}
        aria-current={cursorHere || undefined}
        title={[view.tiedInto && 'tied into', view.cutShort && 'cut short'].filter(Boolean).join(', ') || undefined}
        className={`relative flex ${portrait ? 'gap-0.5' : 'gap-1'}`}
      >
        {cursorHere && !portrait && <span aria-hidden className="absolute inset-y-1 -left-1.5 w-1 rounded-full bg-accent" />}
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
            tall={phone !== undefined}
            tight={portrait}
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
  const selected = selection !== null && b >= selection.first && b <= selection.last
  const looped = inLoopRange(loopRange, b)
  return (
    <div aria-label="Beat strip" data-grid className="flex flex-col gap-2">
      <div
        aria-label={`Bar ${b + 1}`}
        aria-selected={selected || undefined}
        title={looped ? 'In the loop range' : undefined}
        // A selected bar in the loop range keeps the loop shading inside the selection's border.
        // On a phone the bar has no box: the bar numbers or dots show its selection.
        className={
          phone
            ? 'flex flex-col'
            : `flex flex-col gap-1.5 rounded-lg border px-2 pt-1 pb-2 ${selected ? 'border-accent' : looped ? 'border-loop' : 'border-line'} ${
                looped ? 'bg-loop-band' : selected ? 'bg-select' : 'bg-panel'
              }`
        }
      >
        {!phone && (
          <div className="flex items-center text-xs">
            <span className={`font-semibold ${looped ? 'text-loop-ink' : 'text-ink'}`}>Bar {b + 1}</span>
            {!builtIn && (
              <Button
                variant="ghost"
                title={`Delete bar ${b + 1} (Ctrl+Backspace)`}
                aria-label={`Delete bar ${b + 1}`}
                tabIndex={-1}
                onClick={() => dispatch({ type: 'deleteBar', bar: b })}
                className="ml-auto enabled:hover:text-danger!"
              >
                <TrashIcon /> delete
              </Button>
            )}
          </div>
        )}
        <div className={portrait ? 'flex flex-col gap-2' : 'grid grid-cols-4 gap-2'}>
          {pairs(beats.length, portrait).map((pair) => (
            <div key={pair[0]} className={portrait ? 'grid grid-cols-2 gap-2' : 'contents'}>
          {pair.map((beat) => {
            const view = beats[beat]
            const current = cursor.bar === b && cursor.beat === beat
            const switchGrid = () => dispatch({ type: 'setBeatGrid', bar: b, beat, triplet: !view.triplet })
            return (
              <div
                key={beat}
                aria-label={`Bar ${b + 1}, beat ${beat + 1}`}
                data-beat-box
                data-bar={b}
                data-beat={beat}
                aria-current={current || undefined}
                onClick={() => {
                  dispatch({ type: 'moveTo', bar: b, beat })
                  if (portrait) dispatch({ type: 'selectNote', at: null })
                }}
                className={
                  portrait
                    ? 'relative flex min-w-0 flex-col gap-0.5 rounded-lg bg-soft p-1 pt-0'
                    : `relative flex min-w-0 cursor-pointer flex-col gap-1 rounded-xl border p-2 ${looped || selected ? 'bg-card/60' : 'bg-card'} ${
                        current ? 'border-accent ring-2 ring-accent dark:ring-0' : 'border-line'
                      }`
                }
              >
                <div className={`flex items-center gap-1.5 ${portrait ? 'h-7 pl-1.5' : ''}`}>
                  {portrait ? (
                    // The card's click, for the keyboard and a screen reader.
                    <button
                      type="button"
                      aria-label={`Go to beat ${beat + 1}`}
                      onMouseDown={keepFocus}
                      className="h-7 flex-1 cursor-pointer rounded border-0 bg-transparent p-0 text-left font-mono text-[15px]/none font-semibold text-ink focus-visible:-outline-offset-2"
                    >
                      {beat + 1}
                    </button>
                  ) : (
                    <span className="text-lg/none font-bold">{beat + 1}</span>
                  )}
                  {/* In compound time a beat's grid is its three eighths, so it has no switch. */}
                  {!compound && !portrait && <GridSwitch bar={b} beat={beat} triplet={view.triplet} disabled={builtIn} onSwitch={switchGrid} />}
                  {!builtIn && (
                    <Menu
                      label={`Bar ${b + 1}, beat ${beat + 1} menu`}
                      large={portrait}
                      buttonClassName={portrait ? gridButtonClass : undefined}
                      icon={
                        portrait ? (
                          <>
                            {compound ? 'Beat' : view.triplet ? 'Triplets' : '16ths'}
                            <ChevronIcon />
                          </>
                        ) : undefined
                      }
                      items={beatMenu(editor, b, beat, view, compound ? null : switchGrid, dispatch, portrait)}
                    />
                  )}
                </div>
                {rowCells('snare', view.snare, b, beat)}
                <div aria-hidden className={`flex ${portrait ? 'gap-0.5' : 'gap-1'}`}>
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
          ))}
        </div>
      </div>
    </div>
  )
}

/** A beat's one control held upright: its grid's name, in small print, reaching over the card's top edge for a finger. */
const gridButtonClass =
  'relative flex h-7 cursor-pointer touch-manipulation items-center gap-0.5 rounded-md border-0 bg-transparent pr-1 pl-3 text-xs text-mute before:absolute before:inset-x-0 before:-top-2 before:bottom-0 active:bg-hover [&_svg]:size-3.5'

/** The bar's beats in the rows they're drawn in: in pairs held upright, otherwise all in one. */
function pairs(count: number, portrait: boolean): number[][] {
  const beats = Array.from({ length: count }, (_, beat) => beat)
  if (!portrait) return [beats]
  return beats.filter((beat) => beat % 2 === 0).map((beat) => beats.slice(beat, beat + 2))
}

/**
 * A beat card's ⋯ menu: the other grid (none in compound time), a rest in both rows, and, on a
 * bar's first beat, a tie over the barline for each row the core offers one in, ticked when tied.
 * `bothGrids` lists the two grids, with the beat's ticked.
 */
function beatMenu(
  editor: KitEditorState,
  bar: number,
  beat: number,
  view: BeatView,
  switchGrid: (() => void) | null,
  dispatch: (command: EditCommand) => void,
  bothGrids: boolean,
): MenuItem[] {
  const ties = beat === 0 ? ROWS.filter((row) => canTieOverBarline(editor, bar, row)) : []
  const grids = !switchGrid
    ? []
    : bothGrids
      ? [
          { label: '16ths', checked: !view.triplet, onSelect: () => view.triplet && switchGrid() },
          { label: 'Triplets', checked: view.triplet, onSelect: () => !view.triplet && switchGrid() },
        ]
      : [{ label: view.triplet ? 'Switch to sixteenths' : 'Switch to triplets', onSelect: switchGrid }]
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
 * A beat's 16ths | trip switch, its current grid lit, disabled on a built-in exercise. It's left out of the Tab order, which would
 * otherwise stop at every beat twice; the beat's ⋯ menu switches the grid from the keyboard.
 */
function GridSwitch({
  bar,
  beat,
  triplet,
  disabled,
  onSwitch,
}: {
  bar: number
  beat: number
  triplet: boolean
  disabled: boolean
  onSwitch: () => void
}) {
  const option = (grid: 'sixteenth' | 'triplet', label: string) => ({
    value: grid === 'triplet',
    label,
    ariaLabel: `Bar ${bar + 1}, beat ${beat + 1}: ${grid} grid`,
    title: (grid === 'triplet') === triplet ? `On the ${grid} grid` : `Switch to the ${grid} grid`,
  })
  return (
    <Segmented
      label={`Bar ${bar + 1}, beat ${beat + 1} grid`}
      small
      tabbable={false}
      options={[option('sixteenth', '16ths'), option('triplet', 'trip')]}
      value={triplet}
      onChange={onSwitch}
      disabled={disabled}
      className="ml-auto"
    />
  )
}

/**
 * One grid position, a big cell: a hit's disc, a ghost hit on hover when empty, and the hold bar
 * running in from the left where the note sounds on here and out to the right where it sounds on
 * after. At the card's edges the bar runs on to meet the next card's. Where a note stops sounding, a
 * › grip on the cell's right edge shows that its hold can be dragged on.
 */
function Cell({
  row,
  label,
  position,
  holdsOn,
  first,
  last,
  tall,
  tight = false,
  selected = false,
  heard = false,
  marks,
  ...pointer
}: {
  /** The kick row's hits are drawn in its own colour. */
  row: Row
  label: string
  position: PositionState
  /** The note here (struck or held) still sounds at the next position, so the bar runs on. */
  holdsOn: boolean
  /** The beat's first or last cell, whose bar runs on across the card's edge. */
  first: boolean
  last: boolean
  /** At least 44 px tall, for a finger on a phone. */
  tall: boolean
  /** In the phone's cards held upright, 2 px from the next cell and 16 px across into the next beat. */
  tight?: boolean
  /** The selected note, ringed. */
  selected?: boolean
  /** Being heard as the bar plays. */
  heard?: boolean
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
  // To the middle of the 4px gap between cells, or across the card's padding and border to the middle of the gap between cards.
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
      // The press handles the click; the card's own click (moving the cursor) must not follow.
      onClick={(e) => e.stopPropagation()}
      // A press is the strip's own: no context menu, callout or text selection on top of it.
      onContextMenu={(e) => e.preventDefault()}
      className={`group/cell relative flex min-w-0 flex-1 cursor-pointer touch-none items-center justify-center rounded border select-none [-webkit-touch-callout:none] hover:border-accent ${
        selected ? 'border-selection ring-2 ring-selection' : heard ? 'border-accent' : 'border-edge'
      } ${heard ? 'bg-accent-tint' : selected ? 'bg-select' : tight ? 'bg-bg' : 'bg-card'
      } ${!tall ? 'h-10' : tight ? 'h-11 [@media(max-height:700px)]:h-10' : 'h-11'}`}
    >
      {position === 'hold' && <span className={`${holdLine} right-1/2 ${first ? (tight ? '-left-[9px]' : '-left-[14px]') : tight ? '-left-[2px]' : '-left-[3px]'}`} />}
      {sounding && holdsOn && <span className={`${holdLine} left-1/2 ${last ? (tight ? '-right-[9px]' : '-right-[14px]') : tight ? '-right-[2px]' : '-right-[3px]'}`} />}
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
