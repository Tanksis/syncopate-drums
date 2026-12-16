import { useAppStore } from '@/app/store'
import { Segmented } from '@/components/Segmented'
import { FullScreenHeading } from '@/components/Sidebar'
import type { MetronomeSound } from '@/core'
import { METRONOME_SOUNDS } from '@/core'
import { previewMetronomeSound } from '@/features/playback/engine'
import { MetronomeVolume } from './MetronomeVolume'
import { Trainer } from './Trainer'
import { VisualChoice } from './VisualChoice'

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

/** The Metronome's settings over the whole phone screen: the click's sound, heard at once when picked, the volume, visual and trainer. Done closes them. */
export function PhoneMetronomeSettings({ onDone }: { onDone: () => void }) {
  const sound = useAppStore((s) => s.device.metronome.sound)
  return (
    <aside aria-label="Metronome settings" className="flex w-full flex-col bg-panel">
      <FullScreenHeading name="Metronome settings" onClose={onDone} className="px-4 pt-3.5 pb-2.5" />
      <div className="flex min-h-0 flex-1 touch-pan-y flex-col gap-5 overflow-auto px-4 pt-2 pb-5">
        <div className="flex flex-col gap-2">
          <span className="font-semibold">Click</span>
          <Segmented
            label="Click sound"
            options={SOUND_OPTIONS}
            value={sound}
            onChange={pickSound}
            className="flex-col rounded-2xl! [&>button]:h-11 [&>button]:text-base"
          />
        </div>
        <MetronomeVolume />
        <VisualChoice />
        <Trainer />
      </div>
    </aside>
  )
}
