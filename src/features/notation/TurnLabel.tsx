import type { Turn } from '@/core'
import { useTurn } from '@/features/playback/useTurn'

const WORDS: Record<Turn, string> = { call: 'Listen', response: 'Your turn' }

/**
 * Whose turn it is in Call and response, to read from the stool: **Listen** outlined, **Your turn**
 * filled, so the fill alone tells them apart. As wide for either, and invisible without a turn, so
 * nothing beside it moves. `className` sets its size. `TurnAnnouncer` tells screen readers.
 */
export function TurnLabel({ turn, className }: { turn: Turn | undefined; className: string }) {
  return (
    <div
      aria-hidden
      data-turn={turn}
      className={`pointer-events-none grid shrink-0 place-items-center rounded-md border font-semibold whitespace-nowrap ${className} ${
        turn === 'response' ? 'border-accent bg-accent text-on-accent' : 'border-edge bg-card text-ink'
      } ${turn ? '' : 'invisible'}`}
    >
      {(['call', 'response'] as const).map((each) => (
        <span key={each} className={`col-start-1 row-start-1 ${each === turn ? '' : 'invisible'}`}>
          {WORDS[each]}
        </span>
      ))}
    </div>
  )
}

/** Announces each turn once. It's mounted once for the whole app, so rotating into Stand view doesn't say it again. */
export function TurnAnnouncer() {
  const turn = useTurn()
  return (
    <div role="status" className="sr-only">
      {turn && WORDS[turn]}
    </div>
  )
}
