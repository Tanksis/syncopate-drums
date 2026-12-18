import { usePhoneWindow } from '@/app/useMediaQuery'
import { useAppStore } from '@/app/store'
import { Button } from '@/components/Button'
import { phoneMessageClass } from '@/components/phoneMessage'
import { loadDarbukaSounds } from './transport'

/**
 * Says that the darbuka's recordings couldn't be loaded, with Try again, until they are. It floats at
 * the foot of its positioned parent (the sheet), so it moves nothing as it comes and goes; `className`
 * puts it elsewhere. Keep it mounted on the darbuka's screens: a live region only announces what
 * changes in it once it's there.
 */
export function DarbukaSoundsMessage({ className = 'bottom-3' }: { className?: string }) {
  const sounds = useAppStore((s) => s.darbukaSounds)
  const phone = usePhoneWindow()
  const shown = sounds !== 'ok'
  return (
    <div className={`pointer-events-none absolute inset-x-0 z-20 flex justify-center ${phone ? 'px-2' : 'px-3'} ${className}`}>
      <div className={shown ? `pointer-events-auto flex ${phone ? `${phoneMessageClass} w-full max-w-md justify-between` : 'items-center gap-3 rounded-lg border border-line bg-card px-3 py-2 text-sm text-ink shadow-popover'}` : 'sr-only'}>
        <p role="status" className="m-0">
          {sounds === 'failed' && 'Couldn’t load the darbuka sounds'}
          {sounds === 'retrying' && 'Loading the darbuka sounds…'}
        </p>
        {/* Still there while it loads, so keyboard focus isn't lost if that fails too. */}
        {shown && (
          <Button variant={phone ? 'ghost' : 'secondary'} size={phone ? 'lg' : 'md'} className={phone ? 'text-ink!' : ''} onClick={() => void loadDarbukaSounds()}>
            Try again
          </Button>
        )}
      </div>
    </div>
  )
}
