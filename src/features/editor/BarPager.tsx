import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useAppStore } from '@/app/store'
import type { PhoneOrientation } from '@/app/useMediaQuery'
import { SLIDE_MS } from '@/components/useSlide'
import { useSwipe } from '@/components/useSwipe'
import { isKitEditor } from '@/core'
import { linePosition, setLinePosition } from '@/features/notation/linePosition'
import { BeatStrip } from './BeatStrip'
import { DarbukaSteps } from './DarbukaBar'

/** The gap, in px, between one bar's cards and the next's as they slide past each other. */
const GAP = 32

/** How much of a swipe past the first or last bar the cards follow, so it feels like the end. */
const END_PULL = 0.2

/**
 * The phone's beat cards, the cursor's bar. A swipe goes to the bar before or after, its cards coming in
 * beside these under the finger, and lets go onto one bar or the other. It can start on an empty square, but
 * a drag on a note (`data-no-pull`) sets its hold. Any other move to a bar (a number, the +, a tap
 * on the notation) slides the two past each other, straight there however far it is. The notation's
 * line goes with the cards (`linePosition`).
 */
export function BarPager({ orientation }: { orientation: PhoneOrientation }) {
  const kit = useAppStore((s) => isKitEditor(s.editor))
  const current = useAppStore((s) => s.editor.cursor.bar)
  const count = useAppStore((s) => s.editor.exercise.bars.length)
  const exerciseId = useAppStore((s) => s.editor.exercise.id)
  const dispatch = useAppStore((s) => s.dispatch)
  const track = useRef<HTMLDivElement>(null)
  /** The bar drawn beside the cursor's while they slide, on the side it lies on. */
  const [beside, setBeside] = useState<number | null>(null)
  /** How far, in px, the cursor's bar is from its place. */
  const offset = useRef(0)
  /** Where a swipe took hold: that offset, and, if a slide was still under way, how far the line had to go for each px of it. */
  const grabbed = useRef<{ offset: number; line: number } | null>(null)
  const frame = useRef(0)
  const last = useRef<{ bar: number; exerciseId: string } | null>(null)

  const goTo = (bar: number) => () => dispatch({ type: 'moveTo', bar, beat: 0 })
  const swipe = useSwipe({ left: current < count - 1 ? goTo(current + 1) : undefined, right: current > 0 ? goTo(current - 1) : undefined })
  const dx = swipe.offset.x

  // Before the screen is drawn, so a new bar never shows in place before it slides in.
  useLayoutEffect(() => {
    const was = last.current
    last.current = { bar: current, exerciseId }
    const step = track.current!.offsetWidth + GAP
    const place = (px: number, line: number) => {
      offset.current = px
      track.current!.style.transform = px ? `translateX(${px}px)` : ''
      setLinePosition(line)
    }
    const stop = () => {
      cancelAnimationFrame(frame.current)
      frame.current = 0
    }
    const rest = () => {
      stop()
      place(0, current)
      setBeside(null)
    }
    /** Slides the cursor's bar into place from `from` px off it, and the line from where it is. */
    const slide = (from: number) => {
      stop()
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return rest()
      const lineFrom = linePosition()
      place(from, lineFrom)
      let began: number | undefined
      frame.current = requestAnimationFrame(function move(now) {
        began ??= now
        const left = (1 - Math.min(1, (now - began) / SLIDE_MS)) ** 3
        if (left === 0) return rest()
        place(from * left, current + (lineFrom - current) * left)
        frame.current = requestAnimationFrame(move)
      })
    }

    if (dx === 0) grabbed.current = null
    // Just opened, another exercise, or the bar it was on deleted from the end: nothing to slide from.
    if (!was || was.exerciseId !== exerciseId || was.bar >= count) return rest()
    if (was.bar !== current) {
      setBeside(was.bar)
      return slide(offset.current + (was.bar < current ? step : -step))
    }
    if (dx !== 0) {
      stop()
      grabbed.current ??= { offset: offset.current, line: offset.current && (linePosition() - current) / offset.current }
      const px = Math.max(-step, Math.min(step, grabbed.current.offset + dx))
      // Caught in the middle of a slide, the bar it came from stays beside this one, however far off it is.
      if (px * grabbed.current.offset > 0) return place(px, current + px * grabbed.current.line)
      const next = px < 0 ? current + 1 : current - 1
      const there = next >= 0 && next < count
      setBeside(there ? next : null)
      return place(there ? px : px * END_PULL, there ? current - px / step : current)
    }
    // Let go without changing bar.
    if (offset.current !== 0 && frame.current === 0) slide(offset.current)
  }, [current, count, exerciseId, dx])
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  // On another bar, the note selected in the last one is let go, and its sheet with it.
  useEffect(() => {
    const { editor } = useAppStore.getState()
    if (isKitEditor(editor) && editor.noteSelection && editor.noteSelection.bar !== current) dispatch({ type: 'selectNote', at: null })
  }, [current, dispatch])

  // Made once, so following a finger doesn't draw the cards again.
  const cards = useMemo(() => (kit ? <BeatStrip phone={orientation} /> : <DarbukaSteps phone={orientation} />), [kit, orientation])
  const besideCards = useMemo(
    () => beside !== null && (kit ? <BeatStrip phone={orientation} bar={beside} /> : <DarbukaSteps phone={orientation} bar={beside} />),
    [kit, orientation, beside],
  )
  return (
    <div
      {...swipe.props}
      onPointerDown={(e) => {
        if (!(e.target as Element).closest('[data-no-pull]')) swipe.props.onPointerDown(e)
      }}
      className="touch-pan-y"
    >
      <div ref={track} className="relative">
        {cards}
        {beside !== null && (
          <div inert className="absolute top-0 w-full" style={beside < current ? { right: `calc(100% + ${GAP}px)` } : { left: `calc(100% + ${GAP}px)` }}>
            {besideCards}
          </div>
        )}
      </div>
    </div>
  )
}
