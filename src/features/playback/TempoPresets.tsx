import type { PointerEvent } from 'react'
import { useRef } from 'react'
import { cleanRunsOf, useAppStore } from '@/app/store'
import { keepFocus } from '@/components/keepFocus'
import { MinusIcon, PlusIcon } from '@/components/icons'
import type { TempoPreset, TempoPresets } from '@/core'
import { tempoPresetInUse, tempoPresets } from '@/core'

const PRESETS: readonly { preset: TempoPreset; name: string; rule: string }[] = [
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
/** How long a press is held before dragging sets the tempo. */
const HOLD_MS = 400

/**
 * The phone's presets: three pills under the transport, the one in use lit. A tap sets the tempo;
 * a long press on one, then a drag sideways, sets it from there a BPM at a time.
 */
export function TempoPresetPills() {
  const { presets, inUse } = useTempoPresets()
  const setBpm = useAppStore((s) => s.setBpm)
  const press = useRef<{ x: number; from: number; held: boolean; timer: number } | null>(null)

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>, preset: TempoPreset) => {
    e.currentTarget.setPointerCapture?.(e.pointerId)
    const from = presets[preset]
    const timer = window.setTimeout(() => {
      if (!press.current) return
      press.current.held = true
      setBpm(from, { dragging: true })
    }, HOLD_MS)
    press.current = { x: e.clientX, from, held: false, timer }
  }
  const onPointerMove = (e: PointerEvent) => {
    const current = press.current
    if (!current?.held) return
    setBpm(current.from + Math.round((e.clientX - current.x) / PX_PER_BPM), { dragging: true })
  }
  const onPointerUp = (e: PointerEvent, preset: TempoPreset) => {
    const current = press.current
    press.current = null
    if (!current) return
    window.clearTimeout(current.timer)
    if (current.held) setBpm(current.from + Math.round((e.clientX - current.x) / PX_PER_BPM))
    else setBpm(presets[preset])
  }

  return (
    <div role="group" aria-label="Tempo presets" className="flex gap-2">
      {PRESETS.map(({ preset, name, rule }) => (
        <button
          key={preset}
          type="button"
          aria-pressed={inUse === preset}
          title={`${rule}. Hold and drag to set the tempo.`}
          onPointerDown={(e) => onPointerDown(e, preset)}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => onPointerUp(e, preset)}
          onPointerCancel={() => {
            if (press.current) window.clearTimeout(press.current.timer)
            press.current = null
          }}
          onContextMenu={(e) => e.preventDefault()}
          className={`flex h-9 flex-1 cursor-pointer touch-none items-center justify-center gap-1.5 rounded-full border text-sm select-none ${
            inUse === preset ? 'border-selection bg-select text-ink' : 'border-edge bg-card text-mute'
          }`}
        >
          {name}
          <span className={`font-mono tabular-nums ${inUse === preset ? 'text-selection' : 'text-ink'}`}>{presets[preset]}</span>
        </button>
      ))}
    </div>
  )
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
