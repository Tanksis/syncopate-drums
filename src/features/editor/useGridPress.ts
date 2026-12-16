import type { PointerEvent } from 'react'
import { useRef, useState } from 'react'
import { useAppStore } from '@/app/store'
import type { KitEditorState, GridPoint, PositionState, Row } from '@/core'
import { applyEdit } from '@/core'

/** Each mark's glyph, in small print on a marked position. */
export const MARK_GLYPH = { accent: '>', ghost: '( )', flam: '♪', drag: '♬', double: '/', buzz: 'z' } as const

/** A press on a grid position, and (once it moves to another position) the hold end it drags to. */
interface Press {
  pointerId: number
  from: GridPoint
  /** Pressed on a hit or hold bar, so the press can drag that note's hold. */
  onNote: boolean
  /** The pointer has left the pressed position, so the release is not a click. */
  moved: boolean
  to: GridPoint | null
}

/**
 * The grid position of a row under the pointer, anywhere in the grid: in the beat (`[data-beat-box]`)
 * nearest the pointer, so a drag follows on into later beats, kept to that beat's first and last
 * position in the row (`[data-position][data-row]`).
 */
function pointUnder(grid: Element, row: Row, clientX: number, clientY: number): GridPoint | null {
  let nearest: { box: HTMLElement; distance: number } | null = null
  for (const box of grid.querySelectorAll<HTMLElement>('[data-beat-box]')) {
    const r = box.getBoundingClientRect()
    const distance = Math.hypot(Math.max(r.left - clientX, 0, clientX - r.right), Math.max(r.top - clientY, 0, clientY - r.bottom))
    if (!nearest || distance < nearest.distance) nearest = { box, distance }
  }
  if (!nearest) return null
  const positions = [...nearest.box.querySelectorAll(`[data-position][data-row="${row}"]`)]
  const i = positions.findIndex((position) => clientX < position.getBoundingClientRect().right)
  const { bar, beat } = nearest.box.dataset
  return { row, bar: Number(bar), beat: Number(beat), position: i === -1 ? positions.length - 1 : i }
}

export const samePoint = (a: GridPoint | null, b: GridPoint | null) =>
  a?.row === b?.row && a?.bar === b?.bar && a?.beat === b?.beat && a?.position === b?.position

/**
 * Presses on a grid's positions (inside a `[data-grid]` element): a press that stays on its
 * position is a click (`onClick`); one on a note that moves to later positions in its row drags
 * where the note's hold ends, shown live in `shown` (the editor as it would be) and written on
 * release, after which `onHold` is told where the note is.
 */
export function useGridPress(editor: KitEditorState, onClick: (point: GridPoint) => void, onHold?: (from: GridPoint) => void) {
  const dispatch = useAppStore((s) => s.dispatch)
  const [press, setPress] = useState<Press | null>(null)
  // The press as the handlers last left it, which the next event sees even before it has rendered.
  const pressRef = useRef<Press | null>(null)
  const track = (next: Press | null) => {
    pressRef.current = next
    setPress(next)
  }
  const shown = press?.to ? applyEdit(editor, { type: 'setHold', from: press.from, to: press.to }) : editor

  /** The press followed to the pointer: the hold runs through the position under it, in this beat or a later one. */
  const follow = (e: PointerEvent<HTMLElement>, press: Press): Press => {
    const grid = e.currentTarget.closest('[data-grid]')
    const under = grid && pointUnder(grid, press.from.row, e.clientX, e.clientY)
    if (!under) return press
    const moved = press.moved || !samePoint(under, press.from)
    const to = press.onNote && moved ? { ...under, position: under.position + 1 } : null
    return moved !== press.moved || !samePoint(to, press.to) ? { ...press, moved, to } : press
  }

  const handlers = (from: GridPoint, position: PositionState) => ({
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      // A second finger would start a press of its own while the first swipes the bar away.
      if (e.button !== 0 || !e.isPrimary) return
      e.currentTarget.setPointerCapture(e.pointerId)
      track({ pointerId: e.pointerId, from, onNote: position !== 'empty', moved: false, to: null })
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const press = pressRef.current
      if (!press || e.pointerId !== press.pointerId) return
      const next = follow(e, press)
      if (next !== press) track(next)
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      const press = pressRef.current
      if (!press || e.pointerId !== press.pointerId) return
      track(null)
      const last = follow(e, press)
      if (!last.moved) onClick(last.from)
      else if (last.to) {
        dispatch({ type: 'setHold', from: last.from, to: last.to })
        onHold?.(last.from)
      }
    },
    onPointerCancel: () => track(null),
    // Taken by a swipe to another bar, or a pull down on the sheet.
    onLostPointerCapture: () => track(null),
  })

  return { shown, handlers }
}
