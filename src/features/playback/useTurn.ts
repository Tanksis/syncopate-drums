import { useEffect, useState } from 'react'
import { useAppStore } from '@/app/store'
import type { Turn } from '@/core'
import { turnAt } from '@/core'
import { playhead } from './engine'

/**
 * Whose turn the drummer is hearing while Call and response plays, read on each animation frame;
 * undefined when stopped, in the count-in, with the setting off, and while editing, which has no response.
 */
export function useTurn(): Turn | undefined {
  const on = useAppStore((s) => s.playing && s.device.callAndResponse && !s.editing)
  const [turn, setTurn] = useState<Turn>()
  useEffect(() => {
    if (!on) {
      setTurn(undefined)
      return
    }
    let frame = requestAnimationFrame(function step() {
      const head = playhead()
      setTurn(head && turnAt(head.position))
      frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [on])
  // Switched off, it goes at once rather than a render later.
  return on ? turn : undefined
}
