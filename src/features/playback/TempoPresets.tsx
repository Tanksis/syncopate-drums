import type { MouseEvent, PointerEvent } from 'react'
import { useEffect, useRef } from 'react'
import { cleanRunsOf, useAppStore } from '@/app/store'
import { keepFocus } from '@/components/keepFocus'
import { MinusIcon, PlusIcon } from '@/components/icons'
import type { TempoPreset, TempoPresets } from '@/core'
import { tempoPresetInUse, tempoPresets } from '@/core'

export const PRESETS: readonly { preset: TempoPreset; name: string; rule: string }[] = [
  { preset: 'slow', name: 'Slow', rule: '80% of Normal' },
  { preset: 'normal', name: 'Normal', rule: "The exercise's own tempo" },
  { preset: 'goal', name: 'Goal', rule: 'Your best clean run plus 4' },
]

/** The open exercise's tempo presets, and the one its tempo is at (none for a tempo set any other way). */
export function useTempoPresets(): { presets: TempoPresets; inUse: TempoPreset | null } {
  const practice = useAppStore((s) => s.editor.exercise.practice)
  const runs = useAppStore((s) => cleanRunsOf(s, s.editor.exercise))
  const presets = tempoPresets(practice, runs)
  return { presets, inUse: tempoPresetInUse(practice.bpm, presets) }
}

/**
 * Under the sheet on the desktop, beside the clean runs: Tempo, then Slow, Normal and Goal with
 * their BPMs, the one the tempo is at lit. A click sets the tempo.
 */
export function TempoPresetRow() {
  const { presets, inUse } = useTempoPresets()
  const setBpm = useAppStore((s) => s.setBpm)
  return (
    <div role="group" aria-label="Tempo presets" className="flex shrink-0 items-center gap-1.5">
      <span className="mr-0.5 hidden text-xs text-mute @min-[45rem]:inline">Tempo</span>
      {PRESETS.map(({ preset, name, rule }) => (
        <button
          key={preset}
          type="button"
          aria-pressed={inUse === preset}
          title={`${rule}: ${presets[preset]} BPM`}
          onMouseDown={keepFocus}
          onClick={() => setBpm(presets[preset])}
          className={`flex h-7 cursor-pointer items-center gap-1.5 rounded-md border px-2 text-xs whitespace-nowrap ${
            inUse === preset ? 'border-selection bg-select text-ink' : 'border-edge bg-card text-mute hover:border-accent hover:text-ink'
          }`}
        >
          {name}
          <span className={`font-mono tabular-nums ${inUse === preset ? 'text-selection' : 'text-ink'}`}>{presets[preset]}</span>
        </button>
      ))}
    </div>
  )
}

/** How far a held pill is dragged for each BPM. */
const PX_PER_BPM = 4
/** A press that moves this far, in px, before it's held is no tap: a swipe up to the editor, say. */
const MOVED = 10
/** How long a press is held before dragging sets the tempo. */
const HOLD_MS = 400

/**
 * A press on one of the phone's presets: a tap sets the tempo, and a long press, then a drag
 * sideways, sets it from there a BPM at a time. Gives each preset's button its handlers.
 */
export function usePresetPress(presets: TempoPresets) {
  const setBpm = useAppStore((s) => s.setBpm)
  const press = useRef<{ x: number; y: number; from: number; held: boolean; timer: number } | null>(null)
  const drop = () => {
    if (press.current) window.clearTimeout(press.current.timer)
    press.current = null
  }
  // Turning the phone takes the panel away under the finger.
  useEffect(() => () => window.clearTimeout(press.current?.timer), [])
  const dragged = (e: PointerEvent, { from, x }: { from: number; x: number }) => from + Math.round((e.clientX - x) / PX_PER_BPM)

  return (preset: TempoPreset) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0) return
      drop()
      e.currentTarget.setPointerCapture?.(e.pointerId)
      const from = presets[preset]
      const timer = window.setTimeout(() => {
        if (!press.current) return
        press.current.held = true
        setBpm(from, { dragging: true })
      }, HOLD_MS)
      press.current = { x: e.clientX, y: e.clientY, from, held: false, timer }
    },
    onPointerMove: (e: PointerEvent) => {
      const current = press.current
      if (!current) return
      if (current.held) setBpm(dragged(e, current), { dragging: true })
      else if (Math.hypot(e.clientX - current.x, e.clientY - current.y) > MOVED) drop()
    },
    onPointerUp: (e: PointerEvent) => {
      const current = press.current
      drop()
      if (current) setBpm(current.held ? dragged(e, current) : presets[preset])
    },
    onPointerCancel: drop,
    // The swipe up to the editor has taken the finger.
    onLostPointerCapture: drop,
    // The keyboard (detail 0) clicks.
    onClick: (e: MouseEvent) => {
      if (e.detail === 0) setBpm(presets[preset])
    },
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
  })
}

/** The inspector's Tempo presets: each preset's rule, and − + on Normal. */
export function TempoPresetRows() {
  const { presets } = useTempoPresets()
  const setNormalBpm = useAppStore((s) => s.setNormalBpm)
  const step = 'flex size-7 cursor-pointer items-center justify-center rounded-md border border-edge bg-card text-ink hover:text-accent [&>svg]:size-3.5'
  return (
    <div className="flex flex-col">
      {PRESETS.map(({ preset, name, rule }) => (
        <div key={preset} className="flex min-h-9 items-center justify-between gap-2 px-1">
          <span className="text-sm text-mute">{name}</span>
          {preset === 'normal' ? (
            <span className="flex items-center gap-1.5">
              <button type="button" aria-label="Normal slower" onMouseDown={keepFocus} onClick={() => setNormalBpm(presets.normal - 1)} className={step}>
                <MinusIcon />
              </button>
              <span className="min-w-8 text-center font-mono text-sm font-semibold text-ink tabular-nums">{presets.normal}</span>
              <button type="button" aria-label="Normal faster" onMouseDown={keepFocus} onClick={() => setNormalBpm(presets.normal + 1)} className={step}>
                <PlusIcon />
              </button>
            </span>
          ) : (
            <span className="text-right text-sm">
              <span className="font-mono font-semibold text-ink tabular-nums">{presets[preset]}</span>
              <span className="block text-xs text-mute">{rule}</span>
            </span>
          )}
        </div>
      ))}
    </div>
  )
}
