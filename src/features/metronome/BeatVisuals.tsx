import type { RefObject } from 'react'
import { useEffect, useRef } from 'react'
import { useAppStore } from '@/app/store'
import { TICKS_PER_BEAT } from '@/core'
import { beatProgress } from '@/features/playback/engine'

/** How high the bounce rises over the blocks between beats, in px. */
export const BOUNCE_HEIGHT = 44

/**
 * The Bounce visual: a dot over the beat blocks (in `blocks`, each marked `data-beat-block`) that
 * arcs from beat to beat and lands on each block exactly on its beat, timed from the audio clock
 * like the playhead. It is drawn straight to the page each frame, so React isn't asked to render.
 * It needs BOUNCE_HEIGHT of room over the blocks, which its parent keeps whether it plays or not.
 */
export function Bounce({ blocks }: { blocks: RefObject<HTMLElement | null> }) {
  const playing = useAppStore((s) => s.metronomePlaying)
  const on = useAppStore((s) => s.device.metronome.visual === 'bounce')
  const dot = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const marker = dot.current
    if (!marker || !playing || !on) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = requestAnimationFrame(function step() {
      const at = beatProgress(useAppStore.getState().device.metronome.bpm)
      const row = blocks.current
      const cells = row ? [...row.querySelectorAll<HTMLElement>('[data-beat-block]')] : []
      if (!at || !row || cells.length === 0) {
        marker.style.opacity = '0'
      } else {
        const origin = row.getBoundingClientRect()
        const centre = (beat: number) => {
          const box = (cells[beat] ?? cells[0]).getBoundingClientRect()
          return { x: box.left + box.width / 2 - origin.left, y: box.top - origin.top }
        }
        // From the beat heard to the next, the bar's last beat arcing back to its first.
        const beat = Math.floor(at.from.tick / TICKS_PER_BEAT)
        const from = centre(beat)
        const to = centre((beat + 1) % cells.length)
        // With reduced motion, mark the beat without travelling between blocks.
        const t = reducedMotion.matches ? 0 : at.progress
        const x = from.x + (to.x - from.x) * t
        // A parabola from landing to landing: highest halfway, touching down on each beat.
        const y = from.y + (to.y - from.y) * t - 4 * BOUNCE_HEIGHT * t * (1 - t)
        marker.style.opacity = '1'
        marker.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`
      }
      frame = requestAnimationFrame(step)
    })
    return () => {
      cancelAnimationFrame(frame)
      marker.style.opacity = '0'
    }
  }, [playing, on, blocks])
  if (!on) return null
  return <span ref={dot} aria-hidden className="pointer-events-none absolute top-0 left-0 size-3.5 rounded-full bg-selection opacity-0" />
}

/** How long a flash lasts, as a share of the beat. */
const FLASH_SHARE = 0.18

/**
 * The Flash visual: a band across the top of the screen that lights on beat 1, or on every beat,
 * and fades through the beat's first part.
 */
export function Flash() {
  const playing = useAppStore((s) => s.metronomePlaying)
  const { visual, flashOn } = useAppStore((s) => s.device.metronome)
  const band = useRef<HTMLDivElement>(null)
  const on = visual === 'flash'
  useEffect(() => {
    const flash = band.current
    if (!flash || !playing || !on) return
    let frame = requestAnimationFrame(function step() {
      const at = beatProgress(useAppStore.getState().device.metronome.bpm)
      const lit = at && (flashOn === 'everyBeat' || at.from.tick === 0) && at.progress < FLASH_SHARE
      flash.style.opacity = lit ? String(1 - at.progress / FLASH_SHARE) : '0'
      frame = requestAnimationFrame(step)
    })
    return () => {
      cancelAnimationFrame(frame)
      flash.style.opacity = '0'
    }
  }, [playing, on, flashOn])
  if (!on) return null
  return <div ref={band} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-10 h-3 bg-selection opacity-0" />
}
