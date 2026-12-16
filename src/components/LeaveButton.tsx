import { Button } from './Button'
import { BackIcon, CloseIcon } from './icons'

/**
 * The phone's way out of what is open: a back arrow (`back`) at the top left of a screen that slid in and
 * of the editor, or a cross (`close`) on a sheet that came up from the foot. `label` says where it goes or
 * what it closes.
 */
export function LeaveButton({ way, label, onClick }: { way: 'back' | 'close'; label: string; onClick: () => void }) {
  return (
    <Button variant="ghost" size="lg" icon aria-label={label} title={label} onClick={onClick} className="shrink-0 text-ink! active:bg-hover [&_svg]:size-5">
      {way === 'back' ? <BackIcon /> : <CloseIcon />}
    </Button>
  )
}
