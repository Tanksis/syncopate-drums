import type { PointerEvent } from 'react'
import { useRef, useState } from 'react'
import { useAppStore } from '@/app/store'
import type { DarbukaEditorState, DarbukaStep } from '@/core'
import { applyDarbukaEdit } from '@/core'

/** A press on a step, and, once it drags a stroke to another step, the last step it holds through. */
interface Press {
  pointerId: number
  from: DarbukaStep
  /** Pressed on a stroke or its hold, so the press can drag it. */
  onStroke: boolean
  /** The step's box when it was pressed: on a phone, a drag down moves the sheet, and the steps with it. */
  box: DOMRect
  /** The pointer has left the step, so the release is not a tap. */
  moved: boolean
  through: number | null
}

/** How far, in px, a tap may slip off its step. */
const TAP_SLIP = 8

/** How far the pointer is from a box, in px; 0 inside it. */
const distanceTo = (r: DOMRect, { clientX, clientY }: PointerEvent) => Math.hypot(Math.max(r.left - clientX, 0, clientX - r.right), Math.max(r.top - clientY, 0, clientY - r.bottom))

/** The step (`[data-step]`) nearest the pointer, so a drag goes on over a gap, into the next row or off the grid. */
function stepUnder(grid: Element, e: PointerEvent): number {
  let nearest = { step: 0, distance: Infinity }
  for (const step of grid.querySelectorAll<HTMLElement>('[data-step]')) {
    const distance = distanceTo(step.getBoundingClientRect(), e)
    if (distance < nearest.distance) nearest = { step: Number(step.dataset.step), distance }
  }
  return nearest.step
}

/**
 * Presses on the darbuka's steps (inside a `[data-grid]` element): one that stays on its step is a
 * tap; one on a stroke that moves to another step drags how long it's held, shown live in `shown`
 * (the editor as it would be) and written once, on release. One the browser takes away writes
 * nothing, and a second finger is ignored.
 */
export function useStepPress(editor: DarbukaEditorState) {
  const dispatch = useAppStore((s) => s.dispatch)
  const [press, setPress] = useState<Press | null>(null)
  // The press as the handlers last left it, which the next event sees even before it has rendered.
  const pressRef = useRef<Press | null>(null)
  const track = (next: Press | null) => {
    pressRef.current = next
    setPress(next)
  }
  const shown = press && press.through !== null ? applyDarbukaEdit(editor, { type: 'holdThrough', ...press.from, through: press.through }) : editor

  const follow = (e: PointerEvent<HTMLElement>, press: Press): Press => {
    const grid = e.currentTarget.closest('[data-grid]')
    const under = grid ? stepUnder(grid, e) : press.from.position
    const reached = under !== press.from.position
    const moved = press.moved || reached || distanceTo(press.box, e) > TAP_SLIP
    const through = press.onStroke && (reached || press.through !== null) ? under : null
    return moved !== press.moved || through !== press.through ? { ...press, moved, through } : press
  }
  /** The press under way, if this is its pointer. */
  const own = (e: PointerEvent) => (pressRef.current?.pointerId === e.pointerId ? pressRef.current : null)
  const abandon = (e: PointerEvent) => {
    if (own(e)) track(null)
  }

  const handlers = (from: DarbukaStep, onStroke: boolean) => ({
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0 || pressRef.current) return
      e.currentTarget.setPointerCapture(e.pointerId)
      track({ pointerId: e.pointerId, from, onStroke, box: e.currentTarget.getBoundingClientRect(), moved: false, through: null })
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const press = own(e)
      if (!press) return
      const next = follow(e, press)
      if (next !== press) track(next)
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      const press = own(e)
      if (!press) return
      track(null)
      const last = follow(e, press)
      if (!last.moved) dispatch({ type: 'tapStep', ...last.from })
      else if (last.through !== null) dispatch({ type: 'holdThrough', ...last.from, through: last.through })
    },
    onPointerCancel: abandon,
    onLostPointerCapture: abandon,
  })

  return { shown, handlers }
}
