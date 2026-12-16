import { useEffect, useState } from 'react'
import { useAppStore } from '@/app/store'
import { playhead } from './engine'

/** The tick of a bar being heard while the exercise plays, for its squares to light; null otherwise, and while another bar is heard. */
export function useHeardTick(bar: number): number | null {
  const playing = useAppStore((s) => s.playing)
  const [tick, setTick] = useState<number | null>(null)
  useEffect(() => {
    if (!playing) {
      setTick(null)
      return
    }
    let frame = requestAnimationFrame(function read() {
      const position = playhead()?.position
      setTick(position?.bar === bar ? position.tick : null)
      frame = requestAnimationFrame(read)
    })
    return () => cancelAnimationFrame(frame)
  }, [playing, bar])
  return tick
}
