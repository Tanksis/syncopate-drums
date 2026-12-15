import { useEffect, useState } from 'react'
import { useAppStore } from '@/app/store'
import { playhead } from './engine'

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
