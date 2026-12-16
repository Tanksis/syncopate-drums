import { useEffect, useRef } from 'react'
import { useAppStore } from '@/app/store'
import { keepFocus } from '@/components/keepFocus'

const cell = 'h-9 cursor-pointer touch-manipulation rounded-md border font-semibold tabular-nums'

/**
 * The bars of the kit's exercise while editing on a phone held upright, over the sliding line: a finger-sized number for
 * each, scrolling sideways to keep the one being edited in view, and a + that stays put and adds a bar at the end.
 */
export function BarNumbers() {
  const count = useAppStore((s) => s.editor.exercise.bars.length)
  const current = useAppStore((s) => s.editor.cursor.bar)
  const selection = useAppStore((s) => s.editor.selection)
  const dispatch = useAppStore((s) => s.dispatch)
  const row = useRef<HTMLDivElement>(null)
  const goTo = (bar: number) => dispatch({ type: 'moveTo', bar, beat: 0 })
  useEffect(() => {
    row.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [current, count])
  return (
    <div role="group" aria-label="Bars" className="flex shrink-0 gap-1.5 border-b border-line bg-card px-2 py-1">
      <div ref={row} className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none]">
        {Array.from({ length: count }, (_, bar) => {
          // Shift+arrows on a keyboard select several bars, which the bin and the bar menu act on.
          const selected = selection !== null && bar >= selection.first && bar <= selection.last
          return (
            <button
              key={bar}
              type="button"
              data-bar-number={bar}
              aria-label={`Go to bar ${bar + 1}`}
              aria-current={bar === current || undefined}
              tabIndex={-1}
              onMouseDown={keepFocus}
              onClick={() => goTo(bar)}
              className={`${cell} min-w-11 flex-1 ${
                bar === current ? 'border-selection bg-select text-ink' : selected ? 'border-accent bg-transparent text-ink' : 'border-line bg-transparent text-mute'
              }`}
            >
              {bar + 1}
            </button>
          )
        })}
      </div>
      <button
        type="button"
        aria-label="Add a bar at the end"
        title="Add a bar at the end"
        tabIndex={-1}
        onMouseDown={keepFocus}
        onClick={() => {
          goTo(count - 1)
          dispatch({ type: 'addBar' })
        }}
        className={`${cell} w-11 shrink-0 border-dashed border-edge bg-transparent text-mute`}
      >
        +
      </button>
    </div>
  )
}
