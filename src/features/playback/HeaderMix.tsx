import type { KeyboardEvent, PointerEvent } from 'react'
import { useRef } from 'react'
import { useAppStore } from '@/app/store'
import { keepFocus } from '@/components/keepFocus'
import type { Layer, VolumeSetting } from '@/core'
import { MAX_VOLUME, isKitExercise } from '@/core'

/**
 * The layers in the header's Mix row, by the names it shows them under. Groove, which only the kit
 * has, is first: the row ends at the header's right, so Click and Line keep their places without it.
 */
const LAYERS: { layer: Layer; name: string; title: string }[] = [
  { layer: 'groove', name: 'Groove', title: 'The pattern and the feet' },
  { layer: 'click', name: 'Click', title: 'The click' },
  { layer: 'exercise', name: 'Line', title: "The exercise's own notes" },
]

/** How far, in px, the pointer moves sideways for 1%, and before a press counts as a drag. */
const DRAG_PX_PER_PERCENT = 2
const DRAG_START_PX = 4

/**
 * The header's Mix row: a toggle per layer (Groove, Click, Line, the darbuka's without Groove), its dot lit while the layer
 * plays and its volume as a percentage, or Off when muted. A click mutes or unmutes it; dragging
 * sideways on it, or the arrow keys, set its volume. The mutes and volumes are the device's, as
 * before. Under 1400 px wide the percentages and the row's label go, to leave the header room.
 */
export function HeaderMix({ className = '' }: { className?: string }) {
  const kit = useAppStore((s) => isKitExercise(s.editor.exercise))
  return (
    <div role="group" aria-label="Mix" className={`items-center gap-1.5 ${className}`}>
      <span aria-hidden className="mr-1 hidden text-[10px] tracking-wider text-mute uppercase min-[1400px]:inline">
        Mix
      </span>
      {LAYERS.filter(({ layer }) => kit || layer !== 'groove').map((layer) => (
        <MixToggle key={layer.layer} {...layer} />
      ))}
    </div>
  )
}

function MixToggle({ layer, name, title }: { layer: Layer; name: string; title: string }) {
  const setting: VolumeSetting = `${layer}Volume`
  const mute = `${layer}Muted` as const
  const volume = useAppStore((s) => s.device[setting])
  const muted = useAppStore((s) => s.device[mute])
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  const drag = useRef<{ startX: number; startVolume: number; moved: boolean } | undefined>(undefined)
  // Set by a drag, so the click it ends with doesn't mute.
  const dragged = useRef(false)
  const percent = Math.round(volume * 100)

  const setVolume = (value: number, dragging = false) =>
    setDeviceSettings({ [setting]: Math.min(MAX_VOLUME, Math.max(0, Math.round(value * 100) / 100)) }, { dragging })

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return
    dragged.current = false
    drag.current = { startX: e.clientX, startVolume: volume, moved: false }
  }
  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const current = drag.current
    if (!current) return
    const dx = e.clientX - current.startX
    if (!current.moved) {
      if (Math.abs(dx) < DRAG_START_PX) return
      current.moved = true
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    setVolume(current.startVolume + Math.trunc(dx / DRAG_PX_PER_PERCENT) / 100, true)
  }
  const onPointerEnd = () => {
    const moved = drag.current?.moved
    drag.current = undefined
    if (!moved) return
    dragged.current = true
    // Saves the volume the drag left, now.
    setVolume(useAppStore.getState().device[setting])
  }
  const onClick = () => {
    if (dragged.current) {
      dragged.current = false
      return
    }
    setDeviceSettings({ [mute]: !muted })
  }
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const step = { ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05 }[e.key]
    if (step === undefined) return
    e.preventDefault()
    setVolume(volume + step)
  }

  return (
    <button
      type="button"
      aria-label={`${name}, ${muted ? 'off' : `${percent}%`}`}
      aria-pressed={!muted}
      title={`${title}: click to ${muted ? 'turn on' : 'turn off'}; drag sideways or use the arrow keys for the volume`}
      onMouseDown={keepFocus}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onClick={onClick}
      onKeyDown={onKeyDown}
      className={`flex h-8 cursor-ew-resize touch-none items-center gap-1.5 rounded-md border border-line px-2.5 text-xs select-none ${
        muted ? 'bg-transparent text-mute' : 'bg-select text-ink'
      }`}
    >
      <span aria-hidden className={`size-1.5 rounded-full ${muted ? 'bg-edge' : 'bg-selection'}`} />
      {name}
      <span aria-hidden className="hidden w-8 text-right font-mono text-mute tabular-nums min-[1400px]:inline">
        {muted ? 'Off' : `${percent}%`}
      </span>
    </button>
  )
}
