import { useEffect, useId, useRef, useState } from 'react'
import { useAppStore } from '@/app/store'
import { Button } from '@/components/Button'
import { SettingGroup } from '@/components/SettingGroup'
import { Switch } from '@/components/Switch'
import { fieldClass } from '@/components/ValueField'
import { GuideButton } from '@/features/help/HelpPage'
import { MAX_BPM, MAX_GAP_BARS, MAX_RAMP_ADD, MAX_RAMP_EVERY, MIN_METRONOME_BPM, type gapPhase } from '@/core'

/** The pressed state reflects the request immediately. The second line follows the audio clock. */
export function GapButton({ phase }: { phase: ReturnType<typeof gapPhase> }) {
  const enabled = useAppStore((s) => s.device.metronome.gap)
  const setMetronome = useAppStore((s) => s.setMetronome)
  const description = useId()
  return (
    <Button
      size="lg"
      aria-label="Gap"
      aria-pressed={enabled}
      aria-describedby={description}
      title="Alternate bars of click and silence. Set the lengths in More."
      onClick={() => setMetronome({ gap: !enabled })}
      className="w-22 flex-col gap-0! px-1! aria-pressed:border-ink aria-pressed:bg-select"
    >
      Gap
      <span id={description} className="text-[11px] font-medium text-ink tabular-nums">
        {phase ? `${phase.silent ? 'Silent' : 'On'} ${phase.bar}/${phase.total}` : enabled ? 'On' : 'Off'}
      </span>
    </Button>
  )
}

/** More on either screen. Keep the lengths editable even with Gap off. */
export function Trainer({ compact = false }: { compact?: boolean }) {
  const { gap, barsOn, barsOff, bpm, ramp, rampAdd, rampEvery, rampTarget } = useAppStore((s) => s.device.metronome)
  const setMetronome = useAppStore((s) => s.setMetronome)
  const targetHint = useId()
  const hint = bpm === MAX_BPM ? 'At maximum' : rampTarget < bpm ? `Raise target above ${bpm} BPM` : 'Rises to the target, then holds'
  const body = (
    <div id="metronome-trainer" className="flex scroll-mb-3 flex-col gap-2">
      <div className="flex items-center justify-between gap-2 [&>button[role=switch]]:min-h-11">
        <Switch label="Gap" checked={gap} onChange={(gap) => setMetronome({ gap })} />
        <GuideButton topic="gap" />
      </div>
      <TrainerField compact={compact} label="Bars on" value={barsOn} min={1} max={MAX_GAP_BARS} onChange={(barsOn) => setMetronome({ barsOn })} />
      <TrainerField compact={compact} label="Bars off" value={barsOff} min={1} max={MAX_GAP_BARS} onChange={(barsOff) => setMetronome({ barsOff })} />
      <div className="mt-1 flex items-center justify-between gap-2 border-t border-line pt-2 [&>button[role=switch]]:min-h-11">
        <Switch label="Ramp" checked={ramp} onChange={(ramp) => setMetronome({ ramp })} />
        <GuideButton topic="ramp" />
      </div>
      {/* Always one line, so a target that's too low never moves the fields or hides below them. */}
      <p className="m-0 text-xs text-mute" id={targetHint} role="status">{hint}</p>
      <TrainerField compact={compact} label="Add" unit="BPM" value={rampAdd} min={1} max={MAX_RAMP_ADD} onChange={(rampAdd) => setMetronome({ rampAdd })} />
      <TrainerField compact={compact} label="Every" value={rampEvery} min={1} max={MAX_RAMP_EVERY} onChange={(rampEvery) => setMetronome({ rampEvery })} />
      <TrainerField
        compact={compact}
        label="Target"
        unit="BPM"
        value={rampTarget}
        min={MIN_METRONOME_BPM}
        max={MAX_BPM}
        onChange={(rampTarget) => setMetronome({ rampTarget })}
        describedBy={targetHint}
      />
    </div>
  )
  if (compact) return <SettingGroup title="Trainer">{body}</SettingGroup>
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-semibold">Trainer</h3>
      {body}
    </section>
  )
}

interface TrainerFieldProps {
  label: string
  value: number
  unit?: 'bars' | 'BPM'
  describedBy?: string
  min: number
  max: number
  compact: boolean
  onChange: (value: number) => void
}

/** A whole number with bounded steps. Typing only edits a draft until Enter or blur. */
export function TrainerField({ label, value, unit = 'bars', min, max, compact, describedBy, onChange }: TrainerFieldProps) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState<string>()
  const editing = draft !== undefined
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n)))
  const typed = draft?.trim()
  const next = typed && /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(typed) ? clamp(Number(typed)) : value
  const units = unit === 'bars' && next === 1 ? 'bar' : unit

  // Other buttons keep focus on mouse down. Commit before a tap on Done or a stepper.
  useEffect(() => {
    if (!editing) return
    const leave = (e: PointerEvent) => {
      if (e.target !== input.current) input.current?.blur()
    }
    window.addEventListener('pointerdown', leave, true)
    return () => window.removeEventListener('pointerdown', leave, true)
  }, [editing])

  const apply = (n: number) => {
    setDraft(undefined)
    if (n !== value) onChange(n)
  }
  const step = (by: -1 | 1) => (
    <Button
      icon
      size={compact ? 'md' : 'lg'}
      aria-label={`${by === 1 ? 'Increase' : 'Decrease'} ${label.toLowerCase()}`}
      disabled={by === 1 ? next >= max : next <= min}
      onClick={() => apply(clamp(next + by))}
    >
      <span aria-hidden>{by === 1 ? '+' : '−'}</span>
    </Button>
  )
  return (
    <div className="flex items-center justify-between gap-1">
      <label htmlFor={id}>{label}</label>
      <div className="flex items-center gap-1.5">
        {step(-1)}
        <input
          ref={input}
          id={id}
          type="text"
          role="spinbutton"
          inputMode="numeric"
          aria-describedby={describedBy}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={next}
          aria-valuetext={`${next} ${units}`}
          value={draft ?? value}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => apply(next)}
          onKeyDown={(e) => {
            e.stopPropagation()
            if (e.key === 'Enter') e.currentTarget.blur()
            if (e.key === 'Escape') {
              e.preventDefault()
              setDraft(undefined)
              e.currentTarget.select()
            }
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault()
              apply(clamp(next + (e.key === 'ArrowUp' ? 1 : -1)))
            }
          }}
          className={`${fieldClass} text-center ${compact ? 'h-8 w-10' : 'h-11 w-12 text-base'}`}
        />
        <span aria-hidden className="w-7 text-xs text-mute">{units}</span>
        {step(1)}
      </div>
    </div>
  )
}
