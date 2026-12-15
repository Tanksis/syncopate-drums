import type { KeyboardEvent } from 'react'
import { useRef } from 'react'

/**
 * A row of tabs over the panel they switch, underlining the chosen one. Tab reaches the chosen tab,
 * and the arrow keys, Home and End move the choice. `id` names the pair: the panel is `${id}-panel`,
 * labelled by `${id}-${tab}`.
 */
export function TabStrip<T extends string>({
  id,
  label,
  tabs,
  tab,
  onChange,
  className = '',
}: {
  id: string
  label: string
  tabs: readonly { id: T; name: string }[]
  tab: T
  onChange: (tab: T) => void
  className?: string
}) {
  const list = useRef<HTMLDivElement>(null)
  const onKeyDown = (e: KeyboardEvent) => {
    const i = tabs.findIndex((t) => t.id === tab)
    const n = tabs.length
    const keys: Record<string, number> = { ArrowLeft: (i - 1 + n) % n, ArrowRight: (i + 1) % n, Home: 0, End: n - 1 }
    const next = keys[e.key]
    if (next === undefined) return
    e.preventDefault()
    onChange(tabs[next].id)
    list.current?.querySelectorAll<HTMLElement>('[role=tab]')[next]?.focus()
  }
  // Each tab at least as wide as its name, so a long one isn't cut on a narrow phone.
  return (
    <div
      ref={list}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(max-content, 1fr))` }}
      className={`grid border-b border-line ${className}`}
    >
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          id={`${id}-${t.id}`}
          aria-selected={t.id === tab}
          aria-controls={`${id}-panel`}
          tabIndex={t.id === tab ? 0 : -1}
          onClick={() => onChange(t.id)}
          className="-mb-px h-11 cursor-pointer touch-manipulation border-0 border-b-3 border-solid border-transparent bg-transparent font-semibold text-mute aria-selected:border-ink aria-selected:text-ink"
        >
          {t.name}
        </button>
      ))}
    </div>
  )
}
