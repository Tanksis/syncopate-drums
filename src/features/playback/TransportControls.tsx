import { useRef, useState } from 'react'
import { useAppStore } from '@/app/store'
import { keepFocus } from '@/components/keepFocus'
import { MetronomeIcon, MetronomeOffIcon } from '@/components/icons'
import { MAX_BPM, MIN_BPM } from '@/core'

/**
 * The tempo as a number box to type into; `className` gives it its look. `selectOnFocus` selects the
 * tempo when it's clicked, so typing replaces it. Escape puts back the tempo it had when it took the focus.
 */
export function BpmInput({ className, title, selectOnFocus = false }: { className: string; title?: string; selectOnFocus?: boolean }) {
  const bpm = useAppStore((s) => s.editor.exercise.practice.bpm)
  const setBpm = useAppStore((s) => s.setBpm)
  // While typing, the box holds the text as typed. A value in range applies at once, unless
  // more digits could still follow (typing 300 shouldn't play at 30 on the way); Enter or
  // leaving the box applies whatever is there. The text is dropped once the tempo moves from `at`
  // some other way, such as by the − and + beside the box, which leave the focus in it.
  const [typed, setTyped] = useState<{ text: string; at: number } | null>(null)
  const draft = typed?.at === bpm ? typed.text : null
  const before = useRef(bpm)
  const reverting = useRef(false)

  const type = (text: string) => {
    const value = Number(text)
    if (text !== '' && value >= MIN_BPM && value <= MAX_BPM && value * 10 > MAX_BPM) setBpm(value)
    setTyped({ text, at: useAppStore.getState().editor.exercise.practice.bpm })
  }
  const commit = () => {
    if (reverting.current) setBpm(before.current)
    else if (draft !== null && draft !== '') setBpm(Number(draft))
    reverting.current = false
    setTyped(null)
  }

  return (
    <input
      type="number"
      inputMode="numeric"
      aria-label="BPM"
      min={MIN_BPM}
      max={MAX_BPM}
      value={draft ?? bpm}
      onChange={(e) => type(e.target.value)}
      title={title}
      onFocus={(e) => {
        before.current = bpm
        if (selectOnFocus) e.currentTarget.select()
      }}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          // This Escape is the box's own: it doesn't close a drawer or leave the editor too.
          e.stopPropagation()
          reverting.current = true
        }
        if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur()
      }}
      className={className}
    />
  )
}

/** A neutral fill and solid border when on, and dashed in grey when off: the Click toggle. */
const toggleOn = 'border-solid border-edge bg-select font-semibold text-ink'
const toggleOff = 'border-dashed border-edge bg-card text-mute hover:text-ink'

/** Whether the click plays, and how to flip it: the same setting as Mix's Click mute, kept for this device. */
export function useClick() {
  const muted = useAppStore((s) => s.device.clickMuted)
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  return {
    on: !muted,
    title: muted ? 'Turn the click on' : 'Turn the click off (the count-in still plays)',
    toggle: () => setDeviceSettings({ clickMuted: !muted }),
  }
}

/** The phone's Click toggle: a tile with the metronome over "Click", or crossed out over "Off". `slim` is a little lower. */
export function ClickTile({ slim = false }: { slim?: boolean }) {
  const click = useClick()
  return (
    <button
      type="button"
      aria-label="Click"
      aria-pressed={click.on}
      title={click.title}
      onMouseDown={keepFocus}
      onClick={click.toggle}
      className={`flex w-13 shrink-0 cursor-pointer touch-manipulation flex-col items-center justify-center gap-px rounded-xl border text-[11px] font-semibold select-none ${
        slim ? 'h-11' : 'h-12'
      } ${click.on ? toggleOn : toggleOff}`}
    >
      {click.on ? <MetronomeIcon /> : <MetronomeOffIcon />}
      <span>{click.on ? 'Click' : 'Off'}</span>
    </button>
  )
}
