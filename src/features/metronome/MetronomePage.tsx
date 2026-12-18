import { useAppStore } from '@/app/store'
import { BpmStep } from '@/features/playback/BpmStep'
import { BeatBlocks, blockColumns } from './BeatBlocks'
import { Dial } from './Dial'
import { Flash } from './BeatVisuals'
import { PlayButton, RoundButtons, TapTempo, useTapTempo } from './MetronomeScreen'
import { ClicksPerBeatEditor } from './Clicks'
import { TimeSignature } from './RhythmSheet'
import { GapButton, Trainer } from './Trainer'
import { VisualChoice } from './VisualChoice'
import { useMetronomeKeys } from './useMetronomeKeys'
import { useMetronomeBeat } from './useMetronomeBeat'

/** The − and + beside the wheel. */
const stepClass = 'size-12 rounded-md border-edge bg-card text-2xl/none text-ink hover:border-accent hover:text-accent active:border-accent active:text-accent'

/** The widest a beat block is drawn, in px, with the gap after it. */
const BLOCK_PITCH = 128

/**
 * The desktop's Metronome page (ADR 0020): the phone's screen, larger, so a drummer who knows one
 * knows the other. The beat blocks with the bounce; Meter, Clicks and More, which open the panel
 * on the right (`onPanel`, the settings sidebar, holding the time signature, the clicks per beat
 * and the visual and trainer; the header's speaker holds the sound and volume); the tempo wheel with − and +
 * beside it; Tap, Play and Gap; and a line of keys. Space, − + and the arrows, and T work from anywhere
 * on it, and the mouse wheel over the wheel changes the BPM.
 */
export function MetronomePage({ onPanel }: { onPanel: () => void }) {
  const { beat, phase, bpm } = useMetronomeBeat()
  const tap = useTapTempo()
  useMetronomeKeys(tap)
  const beats = useAppStore((s) => s.device.metronome.levels.length)
  const showMore = () => {
    onPanel()
    // The trainer can be below the fold, even if the panel was already open.
    requestAnimationFrame(() => document.getElementById('metronome-trainer')?.scrollIntoView({ block: 'nearest' }))
  }
  return (
    <main aria-label="Metronome" className="relative flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center-safe gap-6 overflow-auto bg-bg p-6 [@media(max-height:860px)]:gap-2 [@media(max-height:860px)]:py-3">
      <Flash />
      <div className="w-full" style={{ maxWidth: blockColumns(beats) * BLOCK_PITCH - 8 }}>
        <BeatBlocks beat={beat} large />
      </div>
      <RoundButtons large onRhythm={onPanel} onMore={showMore} />
      <div className="flex items-center gap-6">
        <BpmStep step={-1} tempo="metronome" className={stepClass}>
          <span aria-hidden>−</span>
        </BpmStep>
        <Dial beat={beat} bpm={bpm} hint="Drag the ring or scroll" />
        <BpmStep step={1} tempo="metronome" className={stepClass}>
          <span aria-hidden>+</span>
        </BpmStep>
      </div>
      <div className="flex items-center gap-4">
        <TapTempo tap={tap} className="w-22">
          Tap
        </TapTempo>
        <PlayButton className="size-16 text-2xl/none" />
        <GapButton phase={phase} />
      </div>
      <p className="m-0 flex gap-5 text-[13px] text-mute">
        <Key keys="Space">play or stop</Key>
        <Key keys="↑ ↓  − +">tempo</Key>
        <Key keys="T">tap</Key>
      </p>
    </main>
  )
}

/** The Metronome screen's own settings, at the top of the desktop's settings sidebar. */
export function MetronomeRhythm() {
  return (
    <>
      <TimeSignature compact />
      <ClicksPerBeatEditor compact />
      <VisualChoice compact />
      <Trainer compact />
    </>
  )
}

/** A key, and what it does. */
function Key({ keys, children }: { keys: string; children: string }) {
  return (
    <span className="whitespace-nowrap">
      <kbd className="font-mono text-ink">{keys}</kbd> {children}
    </span>
  )
}
