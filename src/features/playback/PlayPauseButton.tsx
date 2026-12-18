import { useAppStore } from '@/app/store'
import { keepFocus } from '@/components/keepFocus'
import { togglePause } from './transport'

/** Play: a square button, big enough for a thumb, that a long press doesn't select or call out. */
const roundButtonClass =
  'flex shrink-0 cursor-pointer touch-manipulation select-none items-center justify-center rounded-lg border font-semibold [-webkit-touch-callout:none]'

/** The phone's play/pause, big enough for a thumb. */
export function PlayPauseButton({ className }: { className: string }) {
  const playing = useAppStore((s) => s.playing)
  return (
    <button
      type="button"
      aria-label={playing ? 'Pause' : 'Play'}
      // Keep focus off the buttons, so Space pauses rather than clicking them.
      onMouseDown={keepFocus}
      onClick={togglePause}
      className={`${roundButtonClass} ${className} border-play-button-edge bg-play-button text-lg/none text-on-play-button active:opacity-80`}
    >
      <span aria-hidden>{playing ? '❚❚' : '▶'}</span>
    </button>
  )
}
