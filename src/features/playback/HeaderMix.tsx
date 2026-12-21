import type { KeyboardEvent, WheelEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import { useAppStore } from '@/app/store'
import { Button } from '@/components/Button'
import { SpeakerIcon } from '@/components/icons'
import { Slider } from '@/components/Slider'
import { ValueField } from '@/components/ValueField'
import { keepFocus } from '@/components/keepFocus'
import type { Layer, VolumeSetting } from '@/core'
import { MAX_VOLUME, isKitExercise } from '@/core'

/**
 * The layers in the header's Mix row, by the names it shows them under. Groove, which only the kit
 * has, is first: the row ends at the header's right, so Click and Line keep their places without it.
 */
const LAYERS: { layer: Layer; name: string }[] = [
  { layer: 'groove', name: 'Groove' },
  { layer: 'click', name: 'Click' },
  { layer: 'exercise', name: 'Line' },
]

/** What a mouse wheel's notch, or an arrow key, changes a volume by. */
const STEP = 0.05
/**
 * How far, in px, to scroll for one step. A wheel's notch is always further, how much depending on the
 * screen's scaling, and counts as one step; a touchpad gets there in small ones.
 */
const WHEEL_STEP_PX = 40

/** How near 100% a dragged fader catches on it. The arrow keys, the wheel and typing don't. */
const CATCH = 0.03
const caught = (value: number) => (Math.abs(value - 1) <= CATCH ? 1 : value)

/**
 * The header's Mix row: a toggle per layer (Groove, Click, Line, the darbuka's without Groove), its
 * dot lit while the layer plays and its volume as a percentage, or Off when muted. A click mutes or
 * unmutes it, and never anything else. The speaker before them opens their volumes in one panel, each
 * layer's under its own button: a fader marked at 100%, and a percentage to type. It opens and closes
 * only when asked, at once: on the speaker again, `Esc` or a press outside, never as the pointer moves.
 * The wheel and the arrow keys on a toggle set its volume too. The mutes and volumes are the device's.
 * Under 1280 px wide the percentages are only in the panel, to leave the header room.
 */
export function HeaderMix({ className = '' }: { className?: string }) {
  const kit = useAppStore((s) => isKitExercise(s.editor.exercise))
  const [open, setOpen] = useState(false)
  const row = useRef<HTMLDivElement>(null)

  const close = () => {
    // A percentage still being typed is applied as its field loses the focus, so before the field goes.
    const focused = document.activeElement
    if (focused instanceof HTMLInputElement && row.current?.contains(focused)) focused.blur()
    setOpen(false)
  }

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!(e.target instanceof Node && row.current?.contains(e.target))) close()
    }
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      // A field's own Esc puts its value back.
      if (e.key !== 'Escape' || (e.target instanceof HTMLInputElement && e.target.type === 'text')) return
      e.preventDefault()
      e.stopPropagation()
      // The focus would go with the fader it's on, so it goes back to the speaker.
      const onFader = document.activeElement instanceof HTMLInputElement && row.current?.contains(document.activeElement)
      close()
      if (onFader) row.current?.querySelector('button')?.focus()
    }
    window.addEventListener('pointerdown', onPointerDown, { capture: true })
    window.addEventListener('keydown', onKeyDown, { capture: true })
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, { capture: true })
      window.removeEventListener('keydown', onKeyDown, { capture: true })
    }
  }, [open])

  return (
    <div ref={row} role="group" aria-label="Mix" className={`items-center gap-1.5 ${className}`}>
      <Button size="md" icon aria-label="Volumes" title="Volumes" aria-expanded={open} onClick={() => (open ? close() : setOpen(true))}>
        <SpeakerIcon />
      </Button>
      <div className="relative flex gap-1.5">
        {/* The panel's card, behind the faders: each of those hangs from its own button, to line up with it. */}
        {open && <div className="absolute inset-x-0 top-full z-30 mt-1.5 h-52 rounded-lg border border-line bg-card shadow-popover" />}
        {LAYERS.filter(({ layer }) => kit || layer !== 'groove').map((layer) => (
          <MixToggle key={layer.layer} {...layer} open={open} />
        ))}
      </div>
    </div>
  )
}

function MixToggle({ layer, name, open }: { layer: Layer; name: string; open: boolean }) {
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

  /** Whether the volume is in sight, so the wheel and the arrow keys never change one unseen. */
  const inSight = () => open || window.matchMedia('(min-width: 1280px)').matches

  const onWheel = (e: WheelEvent) => {
    // With Ctrl it's the browser's zoom.
    if (e.ctrlKey || !inSight()) return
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
    if (step === undefined || !inSight()) return
    e.preventDefault()
    setVolume(volume + step)
  }

  return (
    <div className="relative" onWheel={onWheel}>
      <button
        type="button"
        aria-label={`${name}, ${muted ? 'off' : `${percent}%`}`}
        aria-pressed={!muted}
        onMouseDown={keepFocus}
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
        <div role="group" aria-label={`${name} volume`} className="absolute inset-x-0 top-full z-30 mt-1.5 flex h-52 flex-col items-center gap-2 pt-2">
          <div className="relative h-40 w-full">
            {/* 100%, either side of the track. The thumb is 16 px, so its middle stops 8 px from each end. */}
            <span
              aria-hidden
              className="absolute left-1/2 flex w-9 -translate-x-1/2 translate-y-1/2 justify-between"
              style={{ bottom: `calc(8px + (100% - 16px) * ${1 / MAX_VOLUME})` }}
            >
              <span className="h-px w-2 bg-edge" />
              <span className="h-px w-2 bg-edge" />
            </span>
            <Slider
              vertical
              label={`${name} volume`}
              min={0}
              max={MAX_VOLUME}
              step={0.01}
              value={volume}
              reset={1}
              onChange={(value, { dragging }) => {
                const next = dragging ? caught(value) : value
                if (next !== volume || !dragging) setVolume(next, dragging)
              }}
              className={`relative h-full w-full ${muted ? 'opacity-50' : ''}`}
            />
          </div>
          <ValueField
            label={`${name} volume %`}
            value={volume * 100}
            unit="%"
            min={0}
            max={MAX_VOLUME * 100}
            decimals={0}
            onChange={(value) => setVolume(value / 100)}
            className="w-12"
          />
        </div>
      )}
    </div>
  )
}
