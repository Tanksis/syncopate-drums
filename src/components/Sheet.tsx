import { TitleBar } from '@/app/TitleBar'
import { IN_DESKTOP_APP } from '@/app/desktop'
import type { ReactNode } from 'react'
import { LeaveButton } from './LeaveButton'
import { useModalDialog } from './useModalDialog'

/**
 * A phone sheet over the lower part of the screen, with its title and a cross, which closes it; so do
 * Escape and a tap above it. With scrollBody, the cross stays in reach while a long list scrolls.
 */
export function Sheet({ title, onDone, scrollBody = false, children }: { title: string; onDone: () => void; scrollBody?: boolean; children: ReactNode }) {
  const modal = useModalDialog(onDone)
  return (
    <dialog
      {...modal}
      aria-label={title}
      className={`mx-0 mt-auto mb-0 w-full max-w-full rounded-t-2xl border-0 border-t border-line bg-panel p-0 text-ink shadow-popover backdrop:bg-shade/30 ${IN_DESKTOP_APP ? 'max-h-[calc(100dvh-2.75rem)]' : ''}`}
    >
      <div className={`flex flex-col gap-4 px-4 pt-3.5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] ${scrollBody ? 'max-h-[calc(100dvh-2.5rem)]' : ''}`}>
        <div className="-mt-1.5 -mr-3 flex items-center justify-between gap-2">
          <h2 className="m-0 text-base font-semibold">{title}</h2>
          <LeaveButton way="close" label={`Close ${title.toLowerCase()}`} onClick={onDone} />
        </div>
        {scrollBody ? <div className="-mx-4 flex min-h-0 flex-col gap-4 overflow-y-auto px-4 pt-1 pb-3 [mask-image:linear-gradient(to_top,transparent,black_0.75rem)]">{children}</div> : children}
      </div>
      {IN_DESKTOP_APP && <TitleBar modal />}
    </dialog>
  )
}
