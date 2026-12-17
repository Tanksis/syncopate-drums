import { useAppStore } from '@/app/store'
import { Segmented } from '@/components/Segmented'
import { SettingsGroup, SettingsList, ValueRow } from '@/components/SettingsList'
import { FullScreenHeading } from '@/components/Sidebar'
import type { MetronomeSound } from '@/core'
import { METRONOME_SOUNDS } from '@/core'
import { previewMetronomeSound } from '@/features/playback/engine'
import { MetronomeVolume } from './MetronomeVolume'
import { Trainer } from './Trainer'
import { VISUALS, VisualChoice } from './VisualChoice'

/** Each sound's name. */
const SOUND_NAMES: Record<MetronomeSound, string> = {
  beep: 'Beep',
  woodBlock: 'Wood block',
}

/** The sounds to pick from, by name, in order. */
export const SOUND_OPTIONS = METRONOME_SOUNDS.map((s) => ({ value: s, label: SOUND_NAMES[s] }))

/** Picks the click's sound, and plays it once so it's heard at once. */
export function pickSound(sound: MetronomeSound): void {
  const { setMetronome } = useAppStore.getState()
  setMetronome({ sound })
  previewMetronomeSound(useAppStore.getState().device.metronome).catch((error: unknown) => console.error(error))
}

/**
 * The Metronome's settings over the whole phone screen, as Practice's are: the click's sound, heard at once
 * when picked, and its volume, the visual and the trainer. The back arrow closes them.
 */
export function PhoneMetronomeSettings({ onDone }: { onDone: () => void }) {
  const { sound, volume, visual } = useAppStore((s) => s.device.metronome)
  return (
    <aside aria-label="Metronome settings" className="flex w-full flex-col">
      <FullScreenHeading name="Metronome settings" back="the Metronome" onBack={onDone} />
      <SettingsList>
        <SettingsGroup title="Click">
          <ValueRow name="Sound" value={SOUND_NAMES[sound]}>
            <Segmented label="Click sound" fill phone options={SOUND_OPTIONS} value={sound} onChange={pickSound} />
          </ValueRow>
          <ValueRow name="Volume" value={`${Math.round(volume * 100)}%`}>
            <MetronomeVolume phone />
          </ValueRow>
        </SettingsGroup>
        <SettingsGroup title="Display">
          <ValueRow name="Visual" value={VISUALS.find((option) => option.value === visual)?.label ?? ''}>
            <VisualChoice />
          </ValueRow>
        </SettingsGroup>
        <SettingsGroup title="Trainer">
          <Trainer />
        </SettingsGroup>
      </SettingsList>
    </aside>
  )
}
