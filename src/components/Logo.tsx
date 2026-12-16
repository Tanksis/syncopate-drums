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

/** The app's name, with the mark for its "!", sized by the text around it. Read out once, as "Syncopate!". */
export function Wordmark() {
  return (
    <h1 className="m-0 w-4 shrink-0 text-center text-xl font-bold tracking-[-0.035em] whitespace-nowrap min-[760px]:w-[5.375em] min-[760px]:text-base">
      <span className="sr-only">Syncopate!</span>
      <span aria-hidden className="max-[760px]:hidden">Syncopate</span>
      <Mark className="ml-[0.05em] inline-block h-[0.78em] w-auto align-[-0.06em]" />
    </h1>
  )
}
