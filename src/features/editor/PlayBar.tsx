import { useAppStore } from '@/app/store'
import { keepFocus } from '@/components/keepFocus'
import { togglePlayback } from '@/features/playback/transport'

/** Plays the bar being edited over and over (`play` in the transport), or stops, at the foot of the drum kit's editor on a phone held upright. */
export function PlayBar() {
  const playing = useAppStore((s) => s.playing)
  const bar = useAppStore((s) => s.editor.cursor.bar)
  return (
    <button
      type="button"
      onMouseDown={keepFocus}
      onClick={togglePlayback}
      className="flex h-11 min-w-36 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-lg border border-play-button-edge bg-play-button px-4 text-[15px] font-semibold text-on-play-button select-none active:opacity-80"
    >
      <span aria-hidden>{playing ? '■' : '▶'}</span>
      {playing ? 'Stop' : `Play bar ${bar + 1}`}
    </button>
  )
}
