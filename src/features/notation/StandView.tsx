import { useMemo } from 'react'
import { useAppStore } from '@/app/store'
import { isKitExercise, loopBars, loopLabel, meter, standPages } from '@/core'
import { DarbukaSoundsMessage } from '@/features/playback/DarbukaSoundsMessage'
import { TransportDisplay } from '@/features/playback/TransportDisplay'
import { stopExercise } from '@/features/playback/transport'
import { useTurn } from '@/features/playback/useTurn'
import { useBeatCount } from './BeatCount'
import { NotationView } from './NotationView'
import { TurnLabel } from './TurnLabel'

/** A phone on the music stand. Only the half just read turns, leaving the playing bar in place. */
export function StandView() {
  const { name, bars, practice, timeSignature } = useAppStore((s) => s.editor.exercise)
  const kit = useAppStore((s) => isKitExercise(s.editor.exercise))
  const flash = useAppStore((s) => s.device.standFlash)
  const count = useBeatCount(true)
  const callAndResponse = useAppStore((s) => s.device.callAndResponse)
  const turn = useTurn()
  const { beats } = meter(timeSignature)
  // During the count-in, show the page where playback will start. Short exercises never turn.
  const start = loopBars(practice.loopRange, bars.length).first
  const playingBar = count && !count.countIn ? count.bar : start
  const pageBar = bars.length <= 2 ? 0 : playingBar
  const page = useMemo(() => standPages(bars.length, pageBar), [bars.length, pageBar])
  const visible = page.filter((n) => n !== null)
  const label = loopLabel({ first: Math.min(...visible), last: Math.max(...visible) }, bars.length)

  return (
    <main aria-label="Stand view" className="flex h-dvh flex-col overflow-hidden bg-card">
      <header className="relative flex shrink-0 items-center gap-3 border-b border-line pt-[calc(0.5rem+env(safe-area-inset-top))] pb-2 max-[680px]:gap-2 pr-[max(0.75rem,env(safe-area-inset-right))] pl-[max(0.75rem,env(safe-area-inset-left))]">
        {flash && count?.beat === 0 && (
          <span aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-accent motion-safe:animate-[stand-flash_180ms_ease-out_forwards]" />
        )}
        <button
          type="button"
          onClick={stopExercise}
          className="flex h-11 shrink-0 touch-manipulation items-center gap-2 rounded-md bg-play-button px-4 text-base font-semibold text-on-play-button active:opacity-80 max-[680px]:w-11 max-[680px]:justify-center max-[680px]:px-0"
        >
          <span aria-hidden className="size-3 rounded-xs bg-current" />
          <span className="max-[680px]:sr-only">Stop</span>
        </button>
        <TransportDisplay compact />
        <div className="min-w-0 flex-1">
          <h1 className="m-0 truncate text-base font-semibold">{name}</h1>
          <div className="truncate text-sm text-mute tabular-nums">{count?.countIn && 'Count-in · '}{label}</div>
        </div>
        {/* Its room is kept through the count-in, so the header doesn't shift. */}
        {callAndResponse && <TurnLabel turn={turn} className="text-2xl/none max-[680px]:text-xl/none" />}
        {/* The four slots stay put. Only beats in this meter are numbered and light up. */}
        <div aria-hidden className="flex shrink-0 gap-1.5">
          {[0, 1, 2, 3].map((beat) => (
            <span
              key={beat}
              className={`grid size-8 place-items-center max-[680px]:size-6 rounded-sm border text-lg font-semibold tabular-nums ${
                count?.beat === beat ? 'border-accent bg-accent text-on-accent' : beat < beats ? 'border-edge bg-display text-mute' : 'border-line bg-display'
              }`}
            >
              {beat < beats && beat + 1}
            </span>
          ))}
        </div>
      </header>
      <div data-sheet className="relative flex min-h-0 flex-1 bg-paper pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]">
        <NotationView standPage={page} />
        {!kit && <DarbukaSoundsMessage className="bottom-[calc(0.75rem+env(safe-area-inset-bottom))]" />}
      </div>
    </main>
  )
}
