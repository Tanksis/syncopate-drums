import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useAppStore } from '@/app/store'
import { useResolvedTheme } from '@/app/theme'
import type { Exercise } from '@/core'
import { isKitExercise, withLoopRange } from '@/core'
import { drawExercise, notationFontsReady } from '@/features/notation/staff'

/** As many bars as can show at the widest. */
const BARS = 3
/** The largest the notation is drawn, about the size it has while editing. */
const MOST_SCALE = 0.85

/** The exercise's first bars alone, with no loop, as the peek is only to recognise the line by. */
function opening(exercise: Exercise): Exercise {
  const whole = withLoopRange(exercise, null)
  // The same either way, but TypeScript needs to know which kind of bars it is.
  return isKitExercise(whole) ? { ...whole, bars: whole.bars.slice(0, BARS) } : { ...whole, bars: whole.bars.slice(0, BARS) }
}

/** How far a music glyph, a head, rest or tuplet number, reaches above and below where it's placed. */
const GLYPH_REACH = 12

/** The top, bottom and right edge of what's drawn. The music font's boxes are many times taller than its glyphs, so those go by their place. */
function inkOf(svg: SVGSVGElement) {
  let top = Infinity
  let bottom = -Infinity
  let right = 0
  for (const part of svg.querySelectorAll<SVGGraphicsElement>('path, rect, text')) {
    const box = part.getBBox()
    if (box.width === 0 && box.height === 0) continue
    const glyph = part.tagName === 'text' && (part.textContent?.codePointAt(0) ?? 0) >= 0xe000
    const y = Number(part.getAttribute('y'))
    top = Math.min(top, glyph ? y - GLYPH_REACH : box.y)
    bottom = Math.max(bottom, glyph ? y + GLYPH_REACH : box.y + box.height)
    if (!glyph) right = Math.max(right, box.x + box.width)
  }
  return { top, bottom, right }
}

/**
 * The first bars of the open exercise on Home, on one line that fades out at the right where it runs
 * on. A still picture: it doesn't follow the playing, and a tap on it is its button's.
 */
export function LinePeek({ className = '' }: { className?: string }) {
  const exercise = useAppStore((s) => s.editor.exercise)
  const shows = useAppStore((s) => (s.device.notationShows === 'written' ? 'written' : 'played'))
  const theme = useResolvedTheme()
  const first = useMemo(() => opening(exercise), [exercise])
  const box = useRef<HTMLSpanElement>(null)
  const staff = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [ready, setReady] = useState(false)
  const [runsOn, setRunsOn] = useState(false)

  useLayoutEffect(() => {
    let live = true
    notationFontsReady.then(() => live && setReady(true))
    const el = box.current!
    const observer = new ResizeObserver(() =>
      setSize((old) => (old.width === el.clientWidth && old.height === el.clientHeight ? old : { width: el.clientWidth, height: el.clientHeight })),
    )
    observer.observe(el)
    return () => {
      live = false
      observer.disconnect()
    }
  }, [])

  useLayoutEffect(() => {
    const { width, height } = size
    if (!ready || width === 0 || height === 0) return
    // Drawn with room to spare, then cropped to what's on it, as the line leaves room for every mark an edit could add.
    const { svg } = drawExercise(staff.current!, first, null, { width, height: 400, editLine: true }, shows)
    if (!svg) return
    const { top, bottom, right } = inkOf(svg)
    const scale = Math.min(MOST_SCALE, height / (bottom - top))
    svg.setAttribute('width', String(width))
    svg.setAttribute('height', String(height))
    svg.setAttribute('viewBox', `0 ${(top + bottom - height / scale) / 2} ${width / scale} ${height / scale}`)
    svg.removeAttribute('style')
    setRunsOn(right * scale > width + 1 || exercise.bars.length > BARS)
  }, [first, exercise.bars.length, shows, theme, size, ready])

  return (
    <span ref={box} aria-hidden className={`pointer-events-none block overflow-hidden ${runsOn ? '[mask-image:linear-gradient(to_left,transparent,black_5rem)]' : ''} ${className}`}>
      <div ref={staff} />
    </span>
  )
}
