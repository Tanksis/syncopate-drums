import { useAppStore } from '@/app/store'
import { Slider } from '@/components/Slider'
import { ValueField, phoneFieldClass } from '@/components/ValueField'
import { DEFAULT_METRONOME_SETTINGS, MAX_VOLUME } from '@/core'

/**
 * The metronome's volume, for every click: its name, slider and percent side by side, as the Mix's rows
 * are. Under a row of a `phone`'s settings, which names it, only the slider and percent, big enough for a finger.
 */
export function MetronomeVolume({ phone = false }: { phone?: boolean }) {
  const volume = useAppStore((s) => s.device.metronome.volume)
  const setMetronome = useAppStore((s) => s.setMetronome)
  return (
    <div className="flex items-center gap-2">
      {!phone && <span className="w-14 text-mute">Volume</span>}
      <Slider
        label="Volume"
        min={0}
        max={MAX_VOLUME}
        step={0.01}
        value={volume}
        reset={DEFAULT_METRONOME_SETTINGS.volume}
        onChange={(value, { dragging }) => setMetronome({ volume: value }, { dragging })}
        className={`flex-1 ${phone ? 'h-11' : ''}`}
      />
      <ValueField
        label="Volume %"
        value={volume * 100}
        unit="%"
        min={0}
        max={MAX_VOLUME * 100}
        decimals={0}
        onChange={(percent) => setMetronome({ volume: percent / 100 })}
        className={phone ? `w-14 ${phoneFieldClass}` : 'w-12'}
      />
    </div>
  )
}
