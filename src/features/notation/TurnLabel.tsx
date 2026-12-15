import type { Turn } from '@/core'
import { useTurn } from '@/features/playback/useTurn'

const WORDS: Record<Turn, string> = { call: 'Listen', response: 'Play' }

/** Stack both words in one cell so the cue stays still. TurnAnnouncer handles speech. */
export function TurnLabel({ turn, className }: { turn: Turn | undefined; className: string }) {
  return (
    <div
      aria-hidden
      data-turn={turn}
      className={`pointer-events-none grid shrink-0 items-center justify-items-start border-l-[5px] border-current pl-2.5 font-bold tracking-[0.03em] whitespace-nowrap uppercase ${className} ${
        turn === 'response' ? 'text-accent' : 'text-ink'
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
