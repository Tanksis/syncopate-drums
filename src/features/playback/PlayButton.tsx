import { IN_DESKTOP_APP } from '@/app/desktop'
import { useAppStore } from '@/app/store'
import { keepFocus } from '@/components/keepFocus'
import { togglePlayback } from './transport'

/**
 * The header's play/stop button, beside the transport display: the one control in the selection
 * blue, so the strongest on the screen. It plays from the count-in, as Ctrl+Space does.
 */
export function PlayButton() {
  const playing = useAppStore((s) => s.playing)
  return (
    <button
      type="button"
      aria-label={playing ? 'Stop' : 'Play'}
      title="Play from the count-in / stop (Ctrl+Space). Space pauses and resumes."
      // Keep focus off the button, so Space pauses rather than clicking it.
      onMouseDown={keepFocus}
      onClick={togglePlayback}
      className={`flex ${IN_DESKTOP_APP ? 'size-8' : 'size-10'} shrink-0 cursor-pointer items-center justify-center rounded-md border border-play-button-edge bg-play-button text-base/none text-on-play-button hover:opacity-90`}
    >
      <span aria-hidden>{playing ? '■' : '▶'}</span>
    </button>
  )
}
