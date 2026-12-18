import { TitleBar } from '@/app/TitleBar'
import { IN_DESKTOP_APP } from '@/app/desktop'
import type { ReactNode } from 'react'
import { usePhoneWindow } from '@/app/useMediaQuery'
import { Button } from './Button'
import { useModalDialog } from './useModalDialog'

/**
 * A dialog button; `danger` marks the one that changes something for good, `primary` the one that
 * does what the dialog is for.
 */
export function DialogButton({
  children,
  onClick,
  danger = false,
  primary = false,
  disabled = false,
  autoFocus = false,
}: {
  children: ReactNode
  onClick: () => void
  danger?: boolean
  primary?: boolean
  disabled?: boolean
  /** Takes the focus when the dialog opens, so Enter presses it. */
  autoFocus?: boolean
}) {
  return (
    <Button
      variant={danger ? 'danger' : primary ? 'primary' : 'secondary'}
      size="md"
      data-autofocus={autoFocus || undefined}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  )
}

/**
 * A modal with a title, a message and a row of `DialogButton`s. The one marked `autoFocus` has the
 * focus; Escape and clicking outside call `onCancel`. On a phone its buttons and fields are big enough for a finger.
 */
export function Dialog({
  title,
  children,
  buttons,
  onCancel,
}: {
  title: string
  children: ReactNode
  buttons: ReactNode
  onCancel: () => void
}) {
  const modal = useModalDialog(onCancel)
  const phone = usePhoneWindow()
  return (
    <dialog
      {...modal}
      aria-label={title}
      className={`m-auto w-96 max-w-[calc(100vw-2rem)] rounded-lg border border-line bg-card p-0 text-ink shadow-popover backdrop:bg-shade/30 ${IN_DESKTOP_APP ? 'max-h-[calc(100dvh-6rem)]' : ''} ${phone ? '[&_button]:min-h-11 [&_input]:min-h-11' : ''}`}
    >
      <div className="flex flex-col gap-3 p-4">
        <h2 className="m-0 text-base font-bold">{title}</h2>
        <div>{children}</div>
        <div className="flex flex-wrap justify-end gap-2">{buttons}</div>
      </div>
      {IN_DESKTOP_APP && <TitleBar modal />}
    </dialog>
  )
}
