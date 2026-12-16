import type { KeyboardEvent, ReactNode } from 'react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { buttonClass } from './Button'
import { keepFocus } from './keepFocus'

/** The least room, in px, between the panel and the window's left edge. */
const EDGE_PX = 8

/** Where the panel hangs from: the button's box, and whether the keyboard opened it. */
interface Anchor {
  top: number
  bottom: number
  right: number
  byKeyboard: boolean
}

/**
 * A button that opens a small panel of settings under it, its right edge lined up with the button's:
 * not modal, so what's behind it stays in sight and a change shows at once. It closes on the button
 * again, `Esc`, a click or tap outside it, Tab past its last control (or Shift+Tab before its first),
 * or a resize. One taller than the room under the button opens over it, if there's more room there, and
 * scrolls if it's taller than that.
 *
 * A mouse click keeps focus where it was (`keepFocus`), so Space still plays; opened from the keyboard,
 * the focus goes to the panel's first control, and back to the button when `Esc` or Tab closes it.
 * The panel is a `dialog`, so a `Menu` inside it opens in it. `icon` is what the button shows, and
 * `buttonClassName` replaces its look, a kit button's with an icon. `label` names the button and the
 * panel, unless `panelLabel` names the panel. A child function gets a way to close it.
 */
export function Popover({
  label,
  panelLabel = label,
  title = label,
  icon,
  buttonClassName = buttonClass({ size: 'md', icon: true }),
  panelClassName = '',
  controlSelector = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex="0"]',
  children,
}: {
  label: string
  panelLabel?: string
  title?: string
  icon: ReactNode
  buttonClassName?: string
  panelClassName?: string
  /** Which controls Tab reaches, for a panel with a single stop such as a radio group. */
  controlSelector?: string
  children: ReactNode | ((close: () => void) => ReactNode)
}) {
  const [anchor, setAnchor] = useState<Anchor | null>(null)
  const button = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDialogElement>(null)

  const show = (byKeyboard: boolean) => {
    const box = button.current!.getBoundingClientRect()
    setAnchor({ top: box.top, bottom: box.bottom, right: window.innerWidth - box.right, byKeyboard })
  }
  /** The panel's controls the keyboard reaches, in order. */
  const controls = () => [...(panel.current?.querySelectorAll<HTMLElement>(controlSelector) ?? [])]
  /** Closes the panel; if the focus was in it, it goes back to the button. */
  const close = () => {
    if (panel.current?.contains(document.activeElement)) button.current?.focus()
    setAnchor(null)
  }

  useLayoutEffect(() => {
    const el = panel.current
    if (!anchor || !el) return
    const below = window.innerHeight - anchor.bottom - 12
    const above = anchor.top - 12
    const up = el.offsetHeight > below && above > below
    el.style.maxHeight = `${up ? above : below}px`
    if (up) {
      el.style.top = 'auto'
      el.style.bottom = `${window.innerHeight - anchor.top + 6}px`
    }
    // A button near the left edge (the phone's) would hang the panel off the screen: it starts at the edge instead.
    if (el.getBoundingClientRect().left < EDGE_PX) {
      el.style.right = 'auto'
      el.style.left = `${EDGE_PX}px`
    }
    if (anchor.byKeyboard) controls()[0]?.focus({ preventScroll: true })
  }, [anchor])

  useEffect(() => {
    if (!anchor) return
    const dismiss = () => setAnchor(null)
    const onPointerDown = (e: PointerEvent) => {
      if (!(e.target instanceof Node && (button.current?.contains(e.target) || panel.current?.contains(e.target)))) dismiss()
    }
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      // A menu open in the panel takes its own Esc.
      if (e.key !== 'Escape' || panel.current?.querySelector('[role=menu]')) return
      // Ahead of the sidebars' and the editor's keys, which then don't see it.
      e.preventDefault()
      e.stopPropagation()
      close()
    }
    window.addEventListener('pointerdown', onPointerDown, { capture: true })
    window.addEventListener('keydown', onKeyDown, { capture: true })
    window.addEventListener('resize', dismiss)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, { capture: true })
      window.removeEventListener('keydown', onKeyDown, { capture: true })
      window.removeEventListener('resize', dismiss)
    }
  }, [anchor])

  // Tab past the last control, or Shift+Tab before the first, closes the panel, giving focus back to
  // the button, as the panel is drawn at the end of the page, away from it.
  const onPanelKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return
    const all = controls()
    const edge = e.shiftKey ? all[0] : all.at(-1)
    if (edge && document.activeElement !== edge) return
    e.preventDefault()
    close()
  }

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={anchor !== null}
        title={title}
        onMouseDown={keepFocus}
        // A click from Enter or Space has no detail; the mouse's counts its clicks.
        onClick={(e) => (anchor ? setAnchor(null) : show(e.detail === 0))}
        className={buttonClassName}
      >
        {icon}
      </button>
      {anchor &&
        // Fixed, so a scrolling panel around the button doesn't clip it, and in the body, so a moved
        // (transformed) sidebar around the button, which a fixed box is placed from, doesn't move it.
        createPortal(
          <dialog
            ref={panel}
            open
            aria-label={panelLabel}
            onKeyDown={onPanelKeyDown}
            style={{ top: anchor.bottom + 6, right: anchor.right }}
            className={`fixed left-auto z-30 m-0 flex w-72 flex-col gap-3.5 overflow-y-auto overscroll-contain rounded-lg border border-line bg-card p-3 text-ink shadow-popover ${panelClassName}`}
          >
            {typeof children === 'function' ? children(close) : children}
          </dialog>,
          document.body,
        )}
    </>
  )
}
