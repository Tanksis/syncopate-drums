import { useEffect, useState } from 'react'
import { useAppStore } from '@/app/store'
import type { PlayPosition } from '@/core'
import { playhead } from './engine'

/**
 * Where the exercise is heard while it plays, read from the playhead each frame (React skips the
 * render while it's unchanged); null when stopped, and during the count-in, before bar 1.
 */
export function useHeardPosition(): PlayPosition | null {
  const playing = useAppStore((s) => s.playing)
  const [position, setPosition] = useState<PlayPosition | null>(null)
  useEffect(() => {
    if (!playing) {
      setPosition(null)
      return
    }
    let frame = requestAnimationFrame(function step() {
      const head = playhead()
      const next = head && head.position.bar >= 0 ? head.position : null
      setPosition((last) => (last?.bar === next?.bar && last?.tick === next?.tick ? last : next))
      frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [playing])
  return position
}

/** The bar being heard while the exercise plays; null otherwise. */
export function useHeardBar(): number | null {
  const playing = useAppStore((s) => s.playing)
  const [bar, setBar] = useState<number | null>(null)
  useEffect(() => {
    if (!playing) {
      setBar(null)
      return
    }
    let frame = requestAnimationFrame(function step() {
      const head = playhead()
      setBar(head && head.position.bar >= 0 ? head.position.bar : null)
      frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [playing])
  return bar
}
