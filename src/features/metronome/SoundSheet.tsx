import { useAppStore } from '@/app/store'
import { Segmented } from '@/components/Segmented'
import { Sheet } from '@/components/Sheet'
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

/** The phone's Metronome settings: the click's sound, heard at once when picked, the volume, visual and trainer. */
export function SoundSheet({ onDone }: { onDone: () => void }) {
  const sound = useAppStore((s) => s.device.metronome.sound)
  return (
    <Sheet title="Metronome settings" onDone={onDone} scrollBody>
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
    </Sheet>
  )
}
