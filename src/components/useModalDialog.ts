import type { MouseEvent, RefObject, SyntheticEvent } from 'react'
import { useEffect, useRef } from 'react'

/**
 * Shows a <dialog> as a modal while it's mounted, closing it on unmount. Spread the returned props
 * on the dialog: Escape and a click on the backdrop, outside its box, call `onCancel`. On a touch screen the
 * focus starts on the dialog itself, not on a button, which would have a focus ring nobody asked for.
 */
export function useModalDialog(onCancel: () => void): {
  ref: RefObject<HTMLDialogElement | null>
  onCancel: (e: SyntheticEvent) => void
  onClick: (e: MouseEvent) => void
} {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const shown = ref.current
    shown?.showModal()
    const first = shown?.querySelector<HTMLElement>('[data-autofocus]')
    if (shown && !(first instanceof HTMLInputElement) && window.matchMedia('(pointer: coarse)').matches) {
      shown.tabIndex = -1
      shown.style.outline = 'none'
      shown.focus()
    } else first?.focus()
    return () => shown?.close()
  }, [])
  return {
    ref,
    onCancel: (e) => {
      // React also bubbles cancel to the sheet underneath a nested dialog.
      e.stopPropagation()
      e.preventDefault()
      onCancel()
    },
    onClick: (e) => {
      if (e.target === e.currentTarget) onCancel()
    },
  }
}
