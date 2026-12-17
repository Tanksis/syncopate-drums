import { useState } from 'react'
import { useAppStore } from '@/app/store'
import { Button } from '@/components/Button'
import { keepFocus } from '@/components/keepFocus'
import { inLoopRange, loopBars, loopLabel, pickLoopBar } from '@/core'

/**
 * The bars to choose a loop from: the first bar chosen loops alone, a second loops from one to the
 * other, and All bars clears it. The bars in the loop are lit in its colour. Sized for a finger: only the phone has it.
 */
export function LoopPicker() {
  const loopRange = useAppStore((s) => s.editor.exercise.practice.loopRange)
  const barCount = useAppStore((s) => s.editor.exercise.bars.length)
  const loopBar = useAppStore((s) => s.loopBar)
  const loopAll = useAppStore((s) => s.loopAll)
  // The bar chosen first, waiting for the bar the loop runs to.
  const [pick, setPick] = useState<number | null>(null)

  const choose = (bar: number) => {
    const step = pickLoopBar(pick, bar)
    loopBar(bar, { extend: step.extend })
    setPick(step.next)
  }
  const looped = loopRange ? loopBars(loopRange, barCount) : null
  const status =
    pick !== null
      ? `${loopLabel(loopRange, barCount)} loops. Choose another bar to loop up to it.`
      : looped
        ? `${loopLabel(loopRange, barCount)} ${looped.first === looped.last ? 'loops' : 'loop'}. Choose a bar to start a new loop.`
        : 'Choose a bar to loop it, then another to loop from one to the other.'

  return (
    <div className="flex flex-col gap-3">
      <p role="status" className="m-0 text-mute">
        {status}
      </p>
      <div role="group" aria-label="Bars" className="grid grid-cols-5 gap-1.5">
        {Array.from({ length: barCount }, (_, bar) => {
          const on = inLoopRange(loopRange, bar)
          return (
            <button
              key={bar}
              type="button"
              aria-pressed={on}
              aria-label={`Bar ${bar + 1}`}
              onMouseDown={keepFocus}
              onClick={() => choose(bar)}
              className={`flex h-11 cursor-pointer items-center justify-center rounded-md border text-base font-semibold tabular-nums ${
                on ? 'border-loop bg-loop-band text-loop-ink hover:border-loop-ink' : 'border-edge bg-card text-ink hover:border-accent hover:text-accent'
              } ${pick === bar ? 'outline-2 outline-offset-1 outline-loop-ink' : ''}`}
            >
              {bar + 1}
            </button>
          )
        })}
      </div>
      <Button
        size="lg"
        aria-pressed={!loopRange}
        onClick={() => {
          loopAll()
          setPick(null)
        }}
        className="aria-pressed:bg-select aria-pressed:text-ink"
      >
        All bars
      </Button>
    </div>
  )
}
