import { useEffect } from 'react'
import { useAppStore } from '@/app/store'
import { onControl } from '@/components/focus'
import { commandForKey, darbukaKeyCommand, isKitEditor, noteKeyCommand } from '@/core'
import { chooseStroke } from './chooseStroke'

/** Esc leaves editing even when a built-in has temporarily hidden the grid. */
export function useExitEditing() {
  const active = useAppStore((s) => s.keepEditing)
  const setEditing = useAppStore((s) => s.setEditing)
  useEffect(() => {
    if (!active) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('dialog[open], [role=menu]')) return
      e.preventDefault()
      if (onControl(e.target)) e.target.blur()
      setEditing(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [active, setEditing])
}

/**
 * Turns key presses into editor commands, via the open instrument's key map in the core, while the focus is on the page
 * rather than a control (which Shift+Tab moves into); none while a dialog is open. `?` calls
 * `onHelp` instead, L loops the cursor bar or the selection (`loopCursorBars`).
 */
export function useEditorKeys(onHelp: () => void) {
  const dispatch = useAppStore((s) => s.dispatch)
  const loopCursorBars = useAppStore((s) => s.loopCursorBars)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]') || onControl(e.target)) return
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
      const { editor } = useAppStore.getState()
      if (!isKitEditor(editor)) {
        const command = darbukaKeyCommand(e, editor)
        if (!command) return
        e.preventDefault()
        // Held down, Enter would put the stroke on and off again.
        if (e.repeat && (command.type === 'chooseStroke' || command.type === 'tapStep')) return
        if (command.type === 'chooseStroke') chooseStroke(command.choice)
        else dispatch(command)
        return
      }
      // With a note selected, its keys come first: the marks, H, Delete and the arrows.
      const noteCommand = !e.altKey && !e.metaKey ? noteKeyCommand(e, editor) : null
      if (noteCommand) {
        e.preventDefault()
        dispatch(noteCommand)
        return
      }
      const command = commandForKey(e)
      if (!command) return
      e.preventDefault()
      dispatch(command)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [dispatch, loopCursorBars, onHelp])
}

/**
 * Ctrl+Z and Ctrl+Shift+Z while `active` (practising, when the editor's keys aren't on), so a
 * change made from the settings, such as a new time signature, can still be taken back.
 */
export function useUndoKeys(active: boolean) {
  const dispatch = useAppStore((s) => s.dispatch)
  useEffect(() => {
    if (!active) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]') || onControl(e.target)) return
      const command = commandForKey(e)
      if (command?.type !== 'undo' && command?.type !== 'redo') return
      e.preventDefault()
      dispatch(command)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [active, dispatch])
}
