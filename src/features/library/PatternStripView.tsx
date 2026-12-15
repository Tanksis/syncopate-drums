import { useMemo } from 'react'
import type { KitExercise } from '@/core'
import { patternStrip } from '@/core'

/** The gap between one bar's marks and the next's, in px. */
const BAR_GAP = 3

/**
 * An exercise's rhythm as a small strip (ticket 16): a mark per struck snare note on its grid
 * position, wider where it's held, and a thin line under each bar, over its first four bars. In the
 * muted text colour, or the selection blue on the open exercise (`open`). `width` × `height` px.
 */
export function PatternStripView({ exercise, width, height, open = false }: { exercise: KitExercise; width: number; height: number; open?: boolean }) {
  const strip = useMemo(() => patternStrip(exercise), [exercise])
  if (strip.bars === 0) return null
  const barWidth = (width - BAR_GAP * (strip.bars - 1)) / strip.bars
  const markHeight = height - 3
  return (
    <svg aria-hidden width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={`shrink-0 ${open ? 'text-selection' : 'text-mute'}`}>
      {Array.from({ length: strip.bars }, (_, bar) => (
        <rect key={bar} x={bar * (barWidth + BAR_GAP)} y={height - 1} width={barWidth} height={1} fill="currentColor" opacity={0.45} />
      ))}
      {strip.marks.map((mark, i) => {
        const x = mark.bar * (barWidth + BAR_GAP) + (mark.start / strip.barTicks) * barWidth
        const w = Math.max(1.5, (mark.length / strip.barTicks) * barWidth - 1)
        return <rect key={i} x={x} y={0} width={w} height={markHeight} rx={Math.min(1, w / 2)} fill="currentColor" />
      })}
    </svg>
  )
}
