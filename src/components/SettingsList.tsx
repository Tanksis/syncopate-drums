import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { ChevronIcon } from './icons'
import { keepFocus } from './keepFocus'
import { Switch } from './Switch'

/** The room the list's fade takes at its foot, in px: an open control is scrolled clear of it. */
const FADE = 24

/** The list a row is in, which of its rows is open, by its id, and what opens or closes one. */
const List = createContext<{ list: RefObject<HTMLDivElement | null>; open: string | null; toggle: (id: string, row: HTMLElement) => void } | null>(null)

/**
 * A phone's settings: groups of rows in one scrolling list that fades out at the foot. One row is open at a
 * time. When opening one closes another above it, the list scrolls by what that one took, so the row stays
 * under the finger as far as the list can scroll.
 */
export function SettingsList({ children }: { children: ReactNode }) {
  const list = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState<string | null>(null)
  // The row last tapped and where it was then, until the list is drawn again.
  const tapped = useRef<{ row: HTMLElement; top: number } | null>(null)
  useLayoutEffect(() => {
    if (!tapped.current || !list.current) return
    const { row, top } = tapped.current
    tapped.current = null
    list.current.scrollTop += row.getBoundingClientRect().top - top
  }, [open])
  const toggle = (id: string, row: HTMLElement) => {
    tapped.current = { row, top: row.getBoundingClientRect().top }
    setOpen(open === id ? null : id)
  }
  return (
    <List value={{ list, open, toggle }}>
      {/* The browser's own scroll anchoring would move it a second time. */}
      <div
        ref={list}
        className="flex min-h-0 flex-1 touch-pan-y flex-col gap-2.5 overflow-x-hidden overflow-y-auto px-2 pb-6 [mask-image:linear-gradient(to_top,transparent,black_1.5rem)] [overflow-anchor:none]"
      >
        {children}
      </div>
    </List>
  )
}

/** A group of a phone's settings: its name over its rows, on one panel. */
export function SettingsGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="shrink-0 rounded-xl bg-soft px-3 pb-1">
      <h3 className="m-0 pt-3 pb-1 text-[13px]/none font-semibold">{title}</h3>
      {children}
    </section>
  )
}

const rowClass = 'flex min-h-11 w-full items-center justify-between gap-3 text-[15px]'

/** A setting's name and its value. The whole row opens the control under it, or closes it. */
export function ValueRow({ name, value, children }: { name: string; value: string; children: ReactNode }) {
  const list = useContext(List)
  if (!list) throw new Error('A ValueRow goes in a SettingsList')
  const id = useId()
  const isOpen = list.open === id
  return (
    <div>
      <button
        type="button"
        aria-label={`${name}: ${value}`}
        aria-expanded={isOpen}
        aria-controls={isOpen ? id : undefined}
        onMouseDown={keepFocus}
        onClick={(e) => list.toggle(id, e.currentTarget)}
        className={`${rowClass} cursor-pointer touch-manipulation border-0 bg-transparent p-0 text-left`}
      >
        <span className="text-mute">{name}</span>
        <span className="flex min-w-0 items-center gap-2 font-semibold text-ink">
          <span className="truncate">{value}</span>
          <span aria-hidden className={`shrink-0 text-mute ${isOpen ? 'rotate-180' : ''}`}>
            <ChevronIcon />
          </span>
        </span>
      </button>
      {isOpen && <OpenControl id={id} list={list.list}>{children}</OpenControl>}
    </div>
  )
}

/** An open row's control. It is scrolled into view when it opens or grows past the list's foot, never so far that its row goes. */
function OpenControl({ id, list: listRef, children }: { id: string; list: RefObject<HTMLDivElement | null>; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const control = ref.current
    const list = listRef.current
    const row = control?.parentElement
    if (!control || !list || !row) return
    let height = 0
    const observer = new ResizeObserver(() => {
      const grew = control.offsetHeight > height
      height = control.offsetHeight
      const box = list.getBoundingClientRect()
      const hidden = control.getBoundingClientRect().bottom - (box.bottom - FADE)
      const room = row.getBoundingClientRect().top - box.top
      if (!grew || hidden <= 0 || room <= 0) return
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      list.scrollBy({ top: Math.min(hidden, room), behavior: still ? 'auto' : 'smooth' })
    })
    observer.observe(control)
    return () => observer.disconnect()
  }, [listRef])
  return (
    <div ref={ref} id={id} className="flex flex-col gap-2 pt-1 pb-2.5">
      {children}
    </div>
  )
}

/** A setting that can't be changed here: its value stands where a `ValueRow`'s does. */
export function FixedRow({ name, value }: { name: string; value: string }) {
  return (
    <div className={rowClass}>
      <span className="text-mute">{name}</span>
      <span className="pr-6 font-semibold">{value}</span>
    </div>
  )
}

/** A setting that is on or off, with nothing to open. */
export function SwitchRow({ name, checked, onChange }: { name: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <Switch row="phone" label={name} checked={checked} onChange={onChange} />
}

/** A number with a − and a + at its sides, set in the row itself. The + reaches past the row's end, so its sign lines up there. `htmlFor` is the number's id, where it has one. */
export function StepperRow({ name, htmlFor, children }: { name: string; htmlFor?: string; children: ReactNode }) {
  const Name = htmlFor ? 'label' : 'span'
  return (
    <div className={rowClass}>
      <Name htmlFor={htmlFor} className="text-mute">
        {name}
      </Name>
      <div className="-mr-3.5 flex items-center">{children}</div>
    </div>
  )
}

/** A − or + in a `StepperRow`, big enough for a finger, and the number between them. */
export const stepperClass = 'size-11 rounded-md border-transparent bg-transparent text-ink active:text-accent [&>svg]:size-4'
export const stepperNumberClass =
  'h-11 [appearance:textfield] rounded-md border-0 bg-transparent p-0 text-center font-mono text-lg text-ink tabular-nums focus-visible:-outline-offset-4 [&::-webkit-inner-spin-button]:appearance-none'
