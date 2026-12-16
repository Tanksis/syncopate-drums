import type { DarbukaStroke } from '@/core'

/** A darbuka stroke's colour, and its letter's on it. The letter or the name always goes with it. */
export const STROKE_FILL: Record<DarbukaStroke, string> = {
  D: 'bg-kick text-on-kick',
  T: 'bg-snare text-on-accent',
  K: 'bg-hihat text-on-accent',
}
