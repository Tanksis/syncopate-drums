import { useAppStore } from '@/app/store'
import { Segmented } from '@/components/Segmented'
import { SettingGroup } from '@/components/SettingGroup'
import type { FlashOn, MetronomeVisual } from '@/core'

export const VISUALS: readonly { value: MetronomeVisual; label: string; title: string }[] = [
  { value: 'bounce', label: 'Bounce', title: 'A dot that arcs from beat to beat and lands on each' },
  { value: 'ring', label: 'Ring', title: "The dial's dot for the beat lights" },
  { value: 'flash', label: 'Flash', title: 'A band across the top flashes' },
  { value: 'off', label: 'Off', title: 'Only the beat blocks light' },
]

const FLASHES: readonly { value: FlashOn; label: string }[] = [
  { value: 'beatOne', label: 'Beat 1' },
  { value: 'everyBeat', label: 'Every beat' },
]

/**
 * What shows the beat besides the lit block: Bounce (the default), Ring, Flash (on beat 1 or on
 * every beat) or Off. `compact` for the desktop's panel, headed as its groups are; otherwise only the
 * choice, under its row in the phone's settings.
 */
export function VisualChoice({ compact = false }: { compact?: boolean }) {
  const { visual, flashOn } = useAppStore((s) => s.device.metronome)
  const setMetronome = useAppStore((s) => s.setMetronome)
  const body = (
    <div className="flex flex-col gap-2">
      <Segmented label="Visual" fill phone={!compact} options={VISUALS} value={visual} onChange={(next) => setMetronome({ visual: next })} />
      {visual === 'flash' && <Segmented label="Flash on" fill phone={!compact} options={FLASHES} value={flashOn} onChange={(next) => setMetronome({ flashOn: next })} />}
    </div>
  )
  return compact ? <SettingGroup title="Visual">{body}</SettingGroup> : body
}
