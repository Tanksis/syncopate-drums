import type { Ref } from 'react'

/**
 * The mark: an exclamation mark whose dot is pushed off the stem, landing just after it, as a
 * syncopated accent does. The stem takes the text's colour and the dot the accent's, so both follow
 * the mode. Its geometry and rules are in .scratch/logo/spec.md; the files in public/ share it.
 */
export function Mark({ className = '' }: { className?: string }) {
  return (
    // Small, the dot's edge can land past the rounded box, so it mustn't clip.
    <svg viewBox="0 0 46 100" aria-hidden className={`overflow-visible ${className}`}>
      <rect width="22" height="70" rx="5" fill="currentColor" />
      <circle cx="33" cy="88" r="12" fill="var(--color-accent)" />
    </svg>
  )
}

/** The app's name at the top of the phone's Home, as its heading, which `ref` can focus. */
export function HomeWordmark({ ref }: { ref?: Ref<HTMLHeadingElement> }) {
  return (
    <h1 ref={ref} tabIndex={-1} className="m-0 mr-auto text-xl font-bold tracking-[-0.035em] whitespace-nowrap outline-none">
      <span className="sr-only">Syncopate!</span>
      <span aria-hidden>Syncopate</span>
      <Mark className="ml-[0.05em] inline-block h-[0.78em] w-auto align-[-0.06em]" />
    </h1>
  )
}

/** The app's name, with the mark for its "!", sized by the text around it. Read out once, as "Syncopate!". */
export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <h1 className={`m-0 w-4 shrink-0 text-center text-xl font-bold tracking-[-0.035em] whitespace-nowrap ${compact ? 'min-[940px]:w-[5.375em] min-[940px]:text-base' : 'min-[760px]:w-[5.375em] min-[760px]:text-base'}`}>
      <span className="sr-only">Syncopate!</span>
      <span aria-hidden className={compact ? 'max-[940px]:hidden' : 'max-[760px]:hidden'}>Syncopate</span>
      <Mark className="ml-[0.05em] inline-block h-[0.78em] w-auto align-[-0.06em]" />
    </h1>
  )
}
