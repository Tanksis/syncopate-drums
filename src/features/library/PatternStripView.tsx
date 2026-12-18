import { useMemo } from 'react'
import type { Exercise, PatternStrip, StripMark } from '@/core'
import { STROKE_NAME, isKitExercise, patternStrip } from '@/core'

/** The gap between one bar's marks and the next's, in px. */
const BAR_GAP = 3

/** Each mark's fill, and its height as a share of the strip's: the Dum stands over the rim strokes. */
const LOOK: Record<StripMark['kind'], { fill: string; height: number }> = {
  snare: { fill: 'fill-current', height: 1 },
  D: { fill: 'fill-kick', height: 1 },
  T: { fill: 'fill-snare', height: 0.6 },
  K: { fill: 'fill-hihat', height: 0.6 },
}

/**
 * An exercise's rhythm as a small strip (ticket 16): a mark per struck snare note on its grid
 * position, wider where it's held, and a thin line under each bar, over its first four bars. In the
 * muted text colour, or the selection blue on the open exercise (`open`). `width` × `height` px, or
 * narrower where there is less room.
 *
 * A darbuka exercise has a mark per stroke, in the stroke's colour whether it's open or not: the open
 * one has thick blue lines under its bars, and the plain card colour behind it, as the dark Dum is too
 * faint on a selected row. `onTint`, in the phone's rows, has no such box: its Dum is the notation's, which is lighter in dark. It's labelled with its strokes' names, so they don't depend on colour.
 */
export function PatternStripView({ exercise, width, height, open = false, onTint = false }: { exercise: Exercise; width: number; height: number; open?: boolean; onTint?: boolean }) {
  const strip = useMemo(() => patternStrip(exercise), [exercise])
  if (strip.bars === 0) return null
  const kit = isKitExercise(exercise)
  const barWidth = (width - BAR_GAP * (strip.bars - 1)) / strip.bars
  const markHeight = height - 3
  const line = open && !kit ? { height: 2, opacity: 1 } : { height: 1, opacity: 0.45 }
  return (
    <svg
      {...(kit ? { 'aria-hidden': true } : { role: 'img', 'aria-label': strokeNames(strip) })}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={`max-w-full shrink-0 ${open ? 'text-selection' : 'text-mute'} ${open && !kit && !onTint ? 'bg-card ring-2 ring-card' : ''}`}
    >
      {Array.from({ length: strip.bars }, (_, bar) => (
        <rect key={bar} x={bar * (barWidth + BAR_GAP)} y={height - line.height} width={barWidth} height={line.height} fill="currentColor" opacity={line.opacity} />
      ))}
      {strip.marks.map((mark, i) => {
        const x = mark.bar * (barWidth + BAR_GAP) + (mark.start / strip.barTicks) * barWidth
        const w = Math.max(1.5, (mark.length / strip.barTicks) * barWidth - 1)
        const { fill, height: share } = LOOK[mark.kind]
        const h = markHeight * share
        return <rect key={i} x={x} y={markHeight - h} width={w} height={h} rx={Math.min(1, w / 2)} className={open && onTint && mark.kind === 'D' ? 'fill-(--note-kick)' : fill} />
      })}
    </svg>
  )
}

/** The strokes by name, a bar at a time: "Dum, Tek, Tek; silent". */
function strokeNames({ bars, marks }: PatternStrip): string {
  return Array.from({ length: bars }, (_, bar) =>
    marks.flatMap(({ bar: b, kind }) => (b === bar && kind !== 'snare' ? [STROKE_NAME[kind]] : [])).join(', ') || 'silent',
  ).join('; ')
}
