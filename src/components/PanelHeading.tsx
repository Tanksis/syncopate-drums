import type { ReactNode } from 'react'

/** A heading's face: bold, spaced and in capitals. */
export const headingFace = 'font-bold tracking-wider uppercase'

/** The small upper-case label that heads a sidebar or a section: the level under the app's h1, its groups under it. */
export function PanelHeading({ id, className = '', children }: { id?: string; className?: string; children: ReactNode }) {
  return (
    <h2 id={id} className={`mb-1.5 ${className} ${headingFace} text-[11px] text-mute`}>{children}</h2>
  )
}
