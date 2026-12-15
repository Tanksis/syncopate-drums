import { useAppStore } from '@/app/store'
import { Button } from '@/components/Button'
import { keepFocus } from '@/components/keepFocus'
import { fieldClass } from '@/components/ValueField'
import { BpmStep } from './BpmStep'
import { LoopChip } from './LoopChip'
import { BpmInput, ClickTile } from './TransportControls'
import { togglePause } from './transport'

/** Play: a square button, big enough for a thumb, that a long press doesn't select or call out. */
const roundButtonClass =
  'flex shrink-0 cursor-pointer touch-manipulation select-none items-center justify-center rounded-lg border font-semibold [-webkit-touch-callout:none]'

/** The − and + beside the BPM. */
const stepClass = 'rounded-md border-edge bg-panel text-xl/none font-semibold active:border-accent active:text-accent'

/**
 * The phone layout's transport, over the tab bar within reach of a thumb: play/pause, the tempo
 * with − and + buttons that repeat while held, the Click toggle, and Edit, given `onEdit`, to open the editor sheet
 * (which covers the bar). On an example, given `onCopy`, Copy takes Edit's place to make an editable copy.
 * `slim`, with the phone turned sideways, draws it lower, with BPM beside the tempo rather than
 * under it, and keeps it clear of a notch on the right and the home indicator below.
 */
export function TransportBar({ onEdit, onCopy, slim = false }: { onEdit?: () => void; onCopy?: () => void; slim?: boolean }) {
  const step = `${stepClass} ${slim ? 'size-9' : 'size-11'}`
  return (
    <div
      aria-label="Transport"
      role="toolbar"
      className={`flex shrink-0 items-center gap-3 border-t border-line bg-card ${
        slim ? 'pt-1 pr-[max(1rem,env(safe-area-inset-right))] pb-[max(0.25rem,calc(env(safe-area-inset-bottom)-0.75rem))] pl-4' : 'px-3 py-2'
      }`}
    >
      <PlayPauseButton className={slim ? 'size-11' : 'size-12'} />
      <div className="flex items-center gap-2">
        <BpmStep step={-1} className={step}>
          <span aria-hidden>−</span>
        </BpmStep>
        <label className={`flex items-center ${slim ? 'gap-1' : 'flex-col'}`}>
          {/* 16 px or more, so iOS doesn't zoom in when it's focused. */}
          <BpmInput className={`${fieldClass} w-16 [appearance:textfield] px-1 py-1 text-center text-base font-semibold [&::-webkit-inner-spin-button]:appearance-none`} />
          <span className="text-[11px] text-mute">BPM</span>
        </label>
        <BpmStep step={1} className={step}>
          <span aria-hidden>+</span>
        </BpmStep>
      </div>
      <ClickTile slim={slim} />
      {onCopy ? (
        // "Copy to Library" doesn't fit beside the tempo on a phone; its name says it in full.
        <SlotButton aria-label="Copy to Library" title="Copy to Library: make an editable copy" onClick={onCopy}>
          Copy
        </SlotButton>
      ) : (
        onEdit && <SlotButton onClick={onEdit}>Edit</SlotButton>
      )}
    </div>
  )
}

/**
 * The phone's transport on Practice, standing up (ADR 0020): Click, Play and Loop, Play in the
 * middle under the thumb. The tempo is the presets under it, and the settings' Tempo.
 */
export function PracticeTransport() {
  return (
    <div aria-label="Transport" role="toolbar" className="flex shrink-0 items-center justify-center gap-6 border-t border-line bg-card px-3 pt-2.5 pb-2">
      <ClickTile />
      <PlayPauseButton className="size-14" />
      <LoopChip tile />
    </div>
  )
}

/** The phone's play/pause: a round button, big enough for a thumb. */
function PlayPauseButton({ className }: { className: string }) {
  const playing = useAppStore((s) => s.playing)
  return (
    <button
      type="button"
      aria-label={playing ? 'Pause' : 'Play'}
      // Keep focus off the buttons, so Space pauses rather than clicking them.
      onMouseDown={keepFocus}
      onClick={togglePause}
      className={`${roundButtonClass} ${className} border-play-button-edge bg-play-button text-lg/none text-on-play-button active:opacity-80`}
    >
      <span aria-hidden>{playing ? '❚❚' : '▶'}</span>
    </button>
  )
}

/** The button at the right of the bar: Edit, or Copy on an example. */
function SlotButton(props: { 'aria-label'?: string; title?: string; onClick: () => void; children: string }) {
  return (
    <Button size="lg" {...props} className="ml-auto active:border-accent active:text-accent" />
  )
}
