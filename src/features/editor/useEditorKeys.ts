import { useEffect } from 'react'
import { useAppStore } from '@/app/store'
import { onControl } from '@/components/focus'
import { commandForKey } from '@/core'

/**
 * Turns key presses into editor commands, via the core's key map, while the focus is on the page
 * rather than a control (which Shift+Tab moves into); none while a dialog is open. `?` calls
 * `onHelp` instead, L loops the cursor bar or the selection (`loopCursorBars`), and Esc leaves editing.
 */
export function useEditorKeys(onHelp: () => void) {
  const dispatch = useAppStore((s) => s.dispatch)
  const loopCursorBars = useAppStore((s) => s.loopCursorBars)
  const setEditing = useAppStore((s) => s.setEditing)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return
      if (e.key === 'Escape') {
        e.preventDefault()
        if (onControl(e.target) && e.target instanceof HTMLElement) e.target.blur()
        setEditing(false)
        return
      }
      if (onControl(e.target)) {
        return
      }
      if (e.key === '?' && !e.ctrlKey && !e.altKey && !e.metaKey) {
        e.preventDefault()
        onHelp()
        return
      }
      if ((e.key === 'l' || e.key === 'L') && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) {
        e.preventDefault()
        if (!e.repeat) loopCursorBars()
        return
      }
      const command = commandForKey(e)
      if (!command) return
      e.preventDefault()
      dispatch(command)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [dispatch, loopCursorBars, onHelp, setEditing])
}
