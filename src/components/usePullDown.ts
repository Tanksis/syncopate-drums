import type { RefObject } from 'react'
import { useEffect, useRef, useState } from 'react'

/** A pull counts once it has gone this far, in px, or moved this fast, in px per ms, over at least FLICK_MIN px (as a swipe does). */
const PULL_DISTANCE = 70
const FLICK_SPEED = 0.5
const FLICK_MIN = 24
/** Less than this, in px, is the shake of a tap. */
const SHAKE = 4

/**
 * A drag down on a scroller already at its top, as on a phone's sheet or Home: rather than bounce the
 * page, it pulls something down, and past a little way or on a flick calls `onPull`. Without `onPull`
 * there's nothing to pull and every drag scrolls. A drag
 * that starts any other way scrolls as usual, and one on a `[data-no-pull]` is that element's own.
 * A press the finger began on something in the scroller is let go, so the pull doesn't end in a tap there.
 * Touch only: a mouse drags the sheet by its header.
 * `offset` is how far the finger has pulled, for what it pulls to follow.
 */
export function usePullDown(scroller: RefObject<HTMLElement | null>, onPull: (() => void) | undefined) {
  const [offset, setOffset] = useState(0)
  const onPullRef = useRef(onPull)
  onPullRef.current = onPull
  const pullable = onPull !== undefined

  useEffect(() => {
    const el = scroller.current
    if (!el || !pullable) return
    let start: { x: number; y: number; time: number; atTop: boolean } | undefined
    let pulling = false
    let moved = 0
    let pointerId: number | undefined

    const pointerDown = (e: PointerEvent) => {
      if (e.isPrimary) pointerId = e.pointerId
    }
    /** Takes the pointer from whatever captured it as it was pressed. */
    const letGo = (target: EventTarget | null) => {
      if (pointerId === undefined) return
      for (let at = target instanceof Element ? target : null; at && at !== el; at = at.parentElement) {
        if (at.hasPointerCapture(pointerId)) at.releasePointerCapture(pointerId)
      }
    }

    const touchStart = (e: TouchEvent) => {
      // A second finger lets go of a pull.
      if (pulling) setOffset(0)
      pulling = false
      start = undefined
      if (e.touches.length !== 1 || !(e.target instanceof Element) || e.target.closest('[data-no-pull]')) return
      // A dialog opened from the scroller is a layer of its own.
      if (e.target.closest('dialog') !== el.closest('dialog')) return
      const t = e.touches[0]
      start = { x: t.clientX, y: t.clientY, time: e.timeStamp, atTop: el.scrollTop <= 0 }
    }
    const touchMove = (e: TouchEvent) => {
      if (!start?.atTop) return
      const t = e.touches[0]
      const dx = Math.abs(t.clientX - start.x)
      const dy = t.clientY - start.y
      // At the top, the first real move down is the pull's, before the browser can start a bounce.
      if (!pulling) {
        if (Math.max(dx, Math.abs(dy)) < SHAKE) return
        if (dy <= 0 || dx > dy) return (start = undefined)
        pulling = true
        letGo(e.target)
      }
      if (e.cancelable) e.preventDefault()
      moved = Math.max(0, dy)
      setOffset(moved)
    }
    const touchEnd = (e: TouchEvent) => {
      const s = start
      start = undefined
      if (!pulling || !s) return
      pulling = false
      setOffset(0)
      const speed = moved / Math.max(1, e.timeStamp - s.time)
      if (moved >= PULL_DISTANCE || (speed >= FLICK_SPEED && moved >= FLICK_MIN)) onPullRef.current?.()
    }

    /** The system took the touch, as when the phone turns: the pull goes back. */
    const touchCancel = () => {
      if (pulling) setOffset(0)
      pulling = false
      start = undefined
    }

    el.addEventListener('pointerdown', pointerDown)
    el.addEventListener('touchstart', touchStart, { passive: true })
    // Not passive, so a pull can keep the page from bouncing.
    el.addEventListener('touchmove', touchMove, { passive: false })
    el.addEventListener('touchend', touchEnd)
    el.addEventListener('touchcancel', touchCancel)
    return () => {
      if (pulling) setOffset(0)
      el.removeEventListener('pointerdown', pointerDown)
      el.removeEventListener('touchstart', touchStart)
      el.removeEventListener('touchmove', touchMove)
      el.removeEventListener('touchend', touchEnd)
      el.removeEventListener('touchcancel', touchCancel)
    }
  }, [scroller, pullable])

  return offset
}
