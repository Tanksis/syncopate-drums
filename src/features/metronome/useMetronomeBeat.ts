import { useEffect, useState } from 'react'
import { useAppStore } from '@/app/store'
import type { PlayPosition } from '@/core'
import { gapPhase, metronomeBeat } from '@/core'
import { playhead } from '@/features/playback/engine'
import { currentMetronomeBpm } from '@/features/playback/transport'

/** The beat, tempo and Gap phase heard now. Read the scheduled position so a live edit never changes the display early. */
export function useMetronomeBeat() {
  const playing = useAppStore((s) => s.metronomePlaying)
  const savedBpm = useAppStore((s) => s.device.metronome.bpm)
  const [heardBpm, setHeardBpm] = useState<number>()
  const [position, setPosition] = useState<PlayPosition>()

  useEffect(() => {
    setPosition(undefined)
    setHeardBpm(undefined)
    if (!playing) return
    let previous: PlayPosition | undefined
    let previousBpm: number | undefined
    let frame = requestAnimationFrame(function step() {
      const next = playhead()?.position
      // Manual changes take over even between beats and when returning to the saved start.
      const bpm = currentMetronomeBpm()
      if (bpm !== previousBpm) {
        previousBpm = bpm
        setHeardBpm(bpm)
      }
      // A bar can have just one beat. Ignore clicks between beats, but keep every downbeat.
      if (next && (!previous || next.bar !== previous.bar || metronomeBeat(next).beat !== metronomeBeat(previous).beat)) {
        setPosition(next)
        previous = next
      }
      frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [playing])

  const heard = playing && position
  return {
    bpm: playing && heardBpm !== undefined ? heardBpm : savedBpm,
    beat: heard ? metronomeBeat(heard).beat : undefined,
    phase: heard ? gapPhase(heard) : undefined,
  }
}
