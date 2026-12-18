import type { KeyboardEvent, PointerEvent, WheelEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import { useAppStore } from '@/app/store'
import { Slider } from '@/components/Slider'
import { ValueField } from '@/components/ValueField'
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

/** How long the pointer rests on a button before its panel opens, so one passing over opens nothing. */
const OPEN_DELAY_MS = 150
/** How long the panel stays once the pointer has left, so a slip off its edge doesn't lose it. */
const CLOSE_DELAY_MS = 300

/** What a mouse wheel's notch, or an arrow key, changes a volume by. */
const STEP = 0.05
/**
 * How far, in px, to scroll for one step. A wheel's notch is always further, how much depending on the
 * screen's scaling, and counts as one step; a touchpad gets there in small ones.
 */
const WHEEL_STEP_PX = 40

/**
 * The header's Mix row: a toggle per layer (Groove, Click, Line, the darbuka's without Groove), its
 * dot lit while the layer plays and its volume as a percentage, or Off when muted. A click mutes or
 * unmutes it, and never anything else. Resting the pointer on one, or reaching it with the keyboard,
 * opens its volume under it: a slider and a percentage to type. The wheel and the arrow keys on it set
 * the volume too. The mutes and volumes are the device's. Under 1280 px wide the percentages are only in
 * the panels, to leave the header room.
 */
export function HeaderMix({ className = '' }: { className?: string }) {
  const kit = useAppStore((s) => isKitExercise(s.editor.exercise))
  const [open, setOpen] = useState<Layer | null>(null)
  const row = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const inside = useRef(false)

  /** Opens a layer's panel, or with null closes it, after a wait that any later call replaces. */
  const later = (layer: Layer | null, ms: number) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setOpen(layer), ms)
  }
  const now = (layer: Layer | null) => {
    clearTimeout(timer.current)
    setOpen(layer)
  }
  /** Closes the panel soon, unless the pointer is back or a field in the row is being typed in. */
  const leave = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      if (!inside.current && !row.current?.contains(document.activeElement)) setOpen(null)
    }, CLOSE_DELAY_MS)
  }

  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: globalThis.PointerEvent) => {
      if (!(e.target instanceof Node && row.current?.contains(e.target))) now(null)
    }
    // A slider let go away from its panel: the panel goes too.
    const onPointerUp = () => {
      if (!inside.current) leave()
    }
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      // A field's own Esc puts its value back.
      if (e.key !== 'Escape' || (e.target instanceof HTMLInputElement && e.target.type === 'text')) return
      e.preventDefault()
      e.stopPropagation()
      now(null)
    }
    window.addEventListener('pointerdown', onPointerDown, { capture: true })
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('keydown', onKeyDown, { capture: true })
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, { capture: true })
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('keydown', onKeyDown, { capture: true })
    }
  }, [open])

  return (
    <div ref={row} role="group" aria-label="Mix" className={`items-center gap-1.5 ${className}`}>
      <span aria-hidden className="mr-1 hidden text-[10px] tracking-wider text-mute uppercase min-[1400px]:inline">
        Mix
      </span>
      {LAYERS.filter(({ layer }) => kit || layer !== 'groove').map((layer) => (
        <MixToggle
          key={layer.layer}
          {...layer}
          open={open === layer.layer}
          onEnter={(e) => {
            if (e.pointerType !== 'mouse') return
            inside.current = true
            // A slider dragged over a neighbour keeps its own panel.
            if (e.buttons === 0) later(layer.layer, open ? 0 : OPEN_DELAY_MS)
          }}
          onLeave={(e) => {
            inside.current = false
            if (e.buttons === 0) leave()
          }}
          onOpen={() => now(layer.layer)}
          onBlurred={() => {
            if (!inside.current) leave()
          }}
        />
      ))}
    </div>
  )
}

function MixToggle({
  layer,
  name,
  title,
  open,
  onEnter,
  onLeave,
  onOpen,
  onBlurred,
}: {
  layer: Layer
  name: string
  title: string
  open: boolean
  onEnter: (e: PointerEvent) => void
  onLeave: (e: PointerEvent) => void
  onOpen: () => void
  onBlurred: () => void
}) {
  const setting: VolumeSetting = `${layer}Volume`
  const mute = `${layer}Muted` as const
  const volume = useAppStore((s) => s.device[setting])
  const muted = useAppStore((s) => s.device[mute])
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  const scrolled = useRef(0)
  const percent = Math.round(volume * 100)

  /** Sets the volume, which turns on a layer that's off: moving it is asking to hear it. */
  const setVolume = (value: number, dragging = false) =>
    setDeviceSettings({ [setting]: Math.min(MAX_VOLUME, Math.max(0, Math.round(value * 100) / 100)), ...(muted && { [mute]: false }) }, { dragging })

  const onWheel = (e: WheelEvent) => {
    // With Ctrl it's the browser's zoom.
    if (e.ctrlKey) return
    const px = e.deltaMode === 0 ? e.deltaY : Math.sign(e.deltaY) * WHEEL_STEP_PX
    if (Math.sign(px) === Math.sign(scrolled.current)) scrolled.current = 0 // It turned back.
    scrolled.current -= px
    if (Math.abs(scrolled.current) < WHEEL_STEP_PX) return
    const step = Math.sign(scrolled.current) * STEP
    scrolled.current = 0
    setVolume(volume + step, true)
  }
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const step = { ArrowUp: STEP, ArrowRight: STEP, ArrowDown: -STEP, ArrowLeft: -STEP }[e.key]
    if (step === undefined) return
    e.preventDefault()
    setVolume(volume + step)
  }

  return (
    <div className="relative" onPointerEnter={onEnter} onPointerLeave={onLeave} onWheel={onWheel} onBlur={onBlurred}>
      <button
        type="button"
        aria-label={`${name}, ${muted ? 'off' : `${percent}%`}`}
        aria-pressed={!muted}
        onMouseDown={keepFocus}
        onFocus={(e) => e.currentTarget.matches(':focus-visible') && onOpen()}
        onPointerUp={(e) => {
          // A finger can't rest on it, so a tap opens the panel as well.
          if (e.pointerType !== 'mouse') onOpen()
        }}
        onClick={() => setDeviceSettings({ [mute]: !muted })}
        onKeyDown={onKeyDown}
        className={`flex h-8 items-center gap-1.5 rounded-md border border-line px-2.5 text-xs select-none ${
          muted ? 'bg-transparent text-mute' : 'bg-select text-ink'
        }`}
      >
        <span aria-hidden className={`size-1.5 rounded-full ${muted ? 'bg-edge' : 'bg-selection'}`} />
        {name}
        <span aria-hidden className="hidden w-8 text-right font-mono text-mute tabular-nums min-[1280px]:inline">
          {muted ? 'Off' : `${percent}%`}
        </span>
      </button>
      {open && (
        // The padding joins it to the button, so the pointer never crosses a gap on its way.
        <div className="absolute top-full right-0 z-30 pt-1.5">
          <div role="group" aria-label={`${name} volume`} className="flex w-64 flex-col gap-2 rounded-lg border border-line bg-card p-3 text-xs shadow-popover">
            <span className="text-mute">{title}</span>
            <div className="flex items-center gap-2.5">
              <Slider
                label={`${name} volume`}
                min={0}
                max={MAX_VOLUME}
                step={0.01}
                value={volume}
                reset={1}
                onChange={(value, { dragging }) => (value !== volume || !dragging) && setVolume(value, dragging)}
                className={`h-6 flex-1 ${muted ? 'opacity-50' : ''}`}
              />
              <ValueField
                label={`${name} volume %`}
                value={volume * 100}
                unit="%"
                min={0}
                max={MAX_VOLUME * 100}
                decimals={0}
                onChange={(value) => setVolume(value / 100)}
                className="w-14"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
