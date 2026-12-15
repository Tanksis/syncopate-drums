import { useAppStore } from '@/app/store'
import { Popover } from '@/components/Popover'
import { GroupHeadingLevel } from '@/components/SettingGroup'
import { AppearanceIcon, SpeakerIcon, SpeakerMutedIcon } from '@/components/icons'
import { isKitExercise } from '@/core'
import { AppearanceSettings, MetronomeSoundSettings, MixSettings } from './SettingsSidebar'

/**
 * The header's speaker, on either screen: a panel of the screen's own sound, as the settings sidebar
 * holds the screen's own settings. On Practice it's the Mix, the exercise playback's layers, their
 * volumes and mutes; on the Metronome, its click sound and volume. Its speaker is crossed out while
 * what it sets is silent somewhere: a muted layer that the instrument has, or the metronome at 0%.
 */
export function SoundButton() {
  const onMetronome = useAppStore((s) => s.device.screen === 'metronome')
  const muted = useAppStore((s) =>
    onMetronome
      ? s.device.metronome.volume === 0
      : s.device.clickMuted || s.device.exerciseMuted || (s.device.grooveMuted && isKitExercise(s.editor.exercise)),
  )
  const label = onMetronome ? 'Metronome sound' : 'Mix'
  const silence = onMetronome ? 'at 0%' : 'a layer is muted'
  return (
    <Popover label={label} title={muted ? `${label} (${silence})` : label} icon={muted ? <SpeakerMutedIcon /> : <SpeakerIcon />}>
      <GroupHeadingLevel value={2}>{onMetronome ? <MetronomeSoundSettings /> : <MixSettings />}</GroupHeadingLevel>
    </Popover>
  )
}

/** The header's Appearance button, on either screen: a panel of how the app looks on this device. */
export function AppearanceButton() {
  return (
    <Popover label="Appearance" icon={<AppearanceIcon />}>
      <GroupHeadingLevel value={2}>
        <AppearanceSettings />
      </GroupHeadingLevel>
    </Popover>
  )
}
