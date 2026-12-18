import { useState } from 'react'
import { useAppStore } from '@/app/store'
import { usePhoneWindow } from '@/app/useMediaQuery'
import { Button } from '@/components/Button'
import { phoneMessageClass } from '@/components/phoneMessage'
import { downloadExport } from './download'
import { exerciseCount } from './exerciseCount'

/** How long Try again says it's saving, at least, so a try that fails at once is seen to have been made. */
const TRYING_MS = 400

/**
 * Says which exercises couldn't be saved, until they are, with Try again and Export, which are for
 * all of them and take their edits. Its place (`className`) must leave the notation where it is. The
 * line is there, empty and out of the layout, while nothing has failed, so a screen reader hears it fill.
 * On a phone it's a panel of its own (`phoneMessageClass`).
 */
export function SaveFailed({ className = '' }: { className?: string }) {
  const failedSaves = useAppStore((s) => s.failedSaves)
  const library = useAppStore((s) => s.library)
  const folders = useAppStore((s) => s.folders)
  const saveNow = useAppStore((s) => s.saveNow)
  const phone = usePhoneWindow()
  const [trying, setTrying] = useState(false)
  const failed = library.filter((e) => failedSaves.includes(e.id))

  const tryAgain = async () => {
    if (trying) return
    setTrying(true)
    await Promise.all([saveNow(), new Promise((resolve) => setTimeout(resolve, TRYING_MS))])
    setTrying(false)
  }

  const shown = failed.length > 0
  const names = failed.map((e) => e.name).join(', ')
  // The count comes first, as long names are cut off.
  const what = failed.length > 1 ? `${exerciseCount(failed.length)}: ${names}` : names
  const button = { variant: phone ? 'ghost' : 'secondary', size: phone ? 'lg' : 'md', className: `touch-manipulation ${phone ? 'px-2.5! text-ink!' : ''}` } as const
  return (
    <div className={shown ? `flex ${phone ? phoneMessageClass : 'items-center gap-2'} ${className}` : 'sr-only'}>
      <p role="status" title={names} className="m-0 line-clamp-2 min-w-0 flex-1 leading-tight font-semibold wrap-anywhere text-danger">
        {shown && (trying ? `Saving ${what}…` : `Couldn’t save ${what}`)}
      </p>
      {shown && (
        <>
          {/* Not `disabled` while it tries, which would drop the keyboard's focus. */}
          <Button {...button} aria-disabled={trying} onClick={tryAgain}>
            Try again
          </Button>
          <Button {...button} title="Download it as a file, with the edits that aren’t saved" onClick={() => downloadExport(failed, folders)}>
            Export
          </Button>
        </>
      )}
    </div>
  )
}
