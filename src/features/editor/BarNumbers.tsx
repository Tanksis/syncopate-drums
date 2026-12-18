import { useEffect, useRef } from 'react'
import { useAppStore } from '@/app/store'
import { keepFocus } from '@/components/keepFocus'
import { PlusIcon } from '@/components/icons'

const cell = 'h-11 cursor-pointer touch-manipulation rounded-lg border-0 font-mono text-[15px] focus-visible:-outline-offset-2'

/**
 * The bars of the exercise while editing on a phone, over the sliding line, or in the header sideways: a finger-sized number for
 * each, the one being edited filled, scrolling sideways to keep it in view, and a + that stays put and adds a bar at the end.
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
    <div role="group" aria-label="Bars" className="flex shrink-0 gap-0.5 px-2">
      <div ref={row} className="flex min-w-0 flex-1 gap-0.5 overflow-x-auto [scrollbar-width:none]">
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
              className={`${cell} min-w-11 flex-1 pl-3 text-left ${
                bar === current ? 'bg-soft font-semibold text-ink' : selected ? 'bg-soft text-mute' : 'bg-transparent text-mute'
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
        className={`${cell} grid w-11 shrink-0 place-items-center bg-transparent text-mute [&>svg]:size-4`}
      >
        <PlusIcon />
      </button>
    </div>
  )
}
