import { keepFocus } from './keepFocus'

const ROW = {
  desktop: 'min-h-9 w-full flex-row-reverse justify-between px-1 text-sm text-ink hover:bg-hover',
  phone: 'min-h-11 w-full touch-manipulation flex-row-reverse justify-between text-[15px] text-mute',
}

/**
 * An on/off setting: a track and knob, filled in the ink when on (a neutral, not the selection blue), with its label beside it; the
 * whole of it is the button. `labelHidden` leaves the label to screen readers and the `title`, where
 * a row has no room for it. As a `row` its label is at the left and the track at the right; a `phone`'s row is
 * big enough for a finger, with its label grey as its settings' names are. A mouse click keeps focus where it was (`keepFocus`).
 */
export function Switch({
  label,
  checked,
  onChange,
  title,
  labelHidden = false,
  row = false,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  title?: string
  labelHidden?: boolean
  row?: boolean | 'phone'
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={labelHidden ? label : undefined}
      title={title}
      onMouseDown={keepFocus}
      onClick={() => onChange(!checked)}
      className={`group inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-md whitespace-nowrap ${row ? ROW[row === 'phone' ? 'phone' : 'desktop'] : ''}`}
    >
      <span
        aria-hidden
        className="relative h-5 w-9 shrink-0 rounded-md border border-edge bg-bg transition-colors group-aria-checked:border-ink group-aria-checked:bg-ink"
      >
        <span className="absolute top-0.5 left-0.5 size-3.5 rounded-xs border border-edge bg-card transition-transform group-aria-checked:translate-x-4 group-aria-checked:border-bg group-aria-checked:bg-bg" />
      </span>
      {!labelHidden && label}
    </button>
  )
}
