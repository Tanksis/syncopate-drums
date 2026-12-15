import type { PointerEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import { useAppStore } from '@/app/store'
import { keepFocus } from '@/components/keepFocus'
import { inLoopRange, loopBars } from '@/core'
import { playhead } from '@/features/playback/engine'

/**
 * The bar ruler, between the exercise's name and the sheet (ADR 0020): a cell per bar with its
 * number. The loop range is a slate brace over its bars on a pale band. Dragging across the ruler
 * sets the loop; a click on one bar loops that bar, or while editing edits it; a double-click
 * clears the loop. While editing, the bar being edited is braced in the selection blue; while
 * playing, the bar being heard has its number lit. With more bars than fit, it scrolls sideways,
 * keeping the bar being played or edited in view.
 */
export function BarRuler() {
  const barCount = useAppStore((s) => s.editor.exercise.bars.length)
  const loopRange = useAppStore((s) => s.editor.exercise.practice.loopRange)
  const editing = useAppStore((s) => s.editing)
  const edited = useAppStore((s) => s.editor.cursor.bar)
  const setLoop = useAppStore((s) => s.setLoop)
  const loopAll = useAppStore((s) => s.loopAll)
  const dispatch = useAppStore((s) => s.dispatch)
  const heard = useHeardBar()
  // A drag across the ruler, from the bar pressed to the bar under the pointer, shown as it goes
  // and set as the loop when it ends.
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null)
  const ruler = useRef<HTMLDivElement>(null)

  const shownLoop = drag && drag.from !== drag.to ? { first: Math.min(drag.from, drag.to), last: Math.max(drag.from, drag.to) } : loopRange && loopBars(loopRange, barCount)
  const inShownLoop = (bar: number) => (drag && drag.from !== drag.to ? shownLoop !== null && bar >= shownLoop.first && bar <= shownLoop.last : inLoopRange(loopRange, bar))

  const kept = heard ?? (editing ? edited : null)
  useEffect(() => {
    if (kept === null) return
    ruler.current?.querySelector(`[data-ruler-bar="${kept}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [kept])

  const barAt = (e: PointerEvent) => {
    const cell = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-ruler-bar]')
    return cell ? Number(cell.dataset.rulerBar) : null
  }
  const onPointerDown = (e: PointerEvent<HTMLElement>, bar: number) => {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDrag({ from: bar, to: bar })
  }
  const onPointerMove = (e: PointerEvent) => {
    if (!drag) return
    const bar = barAt(e)
    if (bar !== null && bar !== drag.to) setDrag({ ...drag, to: bar })
  }
  const onPointerUp = () => {
    if (!drag) return
    setDrag(null)
    if (drag.from !== drag.to) setLoop(Math.min(drag.from, drag.to), Math.max(drag.from, drag.to))
    else if (editing) dispatch({ type: 'moveTo', bar: drag.from, beat: 0 })
    else setLoop(drag.from, drag.from)
  }

  return (
    <div
      ref={ruler}
      role="group"
      aria-label="Bar ruler"
      title="Drag across bars to loop them; click a bar to loop it; double-click for all bars"
      onDoubleClick={loopAll}
      className="flex h-6 shrink-0 overflow-x-auto overflow-y-hidden rounded border border-line bg-card [scrollbar-width:none] select-none"
    >
      {Array.from({ length: barCount }, (_, bar) => {
        const looped = inShownLoop(bar)
        const first = looped && (shownLoop?.first === bar || bar === 0)
        const last = looped && (shownLoop?.last === bar || bar === barCount - 1)
        const editedHere = editing && bar === edited
        return (
          <button
            key={bar}
            type="button"
            data-ruler-bar={bar}
            tabIndex={-1}
            aria-label={`Bar ${bar + 1}${looped ? ', in the loop' : ''}${editedHere ? ', being edited' : ''}${heard === bar ? ', playing' : ''}`}
            aria-current={editedHere || undefined}
            onMouseDown={keepFocus}
            onPointerDown={(e) => onPointerDown(e, bar)}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={() => setDrag(null)}
            className={`relative min-w-8 flex-1 basis-0 cursor-pointer touch-none border-0 border-l border-line pl-1.5 text-left font-mono text-[11px] first:border-l-0 ${
              looped ? 'bg-loop-band text-loop-ink' : 'bg-transparent text-mute hover:text-ink'
            } ${heard === bar ? 'font-bold text-selection!' : ''}`}
          >
            {looped && (
              <span
                aria-hidden
                className={`pointer-events-none absolute inset-0 border-t-2 border-loop ${first ? 'border-l-2' : ''} ${last ? 'border-r-2' : ''}`}
              />
            )}
            {editedHere && <span aria-hidden className="pointer-events-none absolute inset-0 border-2 border-selection" />}
            <span className="relative">{bar + 1}</span>
          </button>
        )
      })}
    </div>
  )
}

/** The bar being heard while the exercise plays, read from the playhead each frame; null otherwise. */
function useHeardBar(): number | null {
  const playing = useAppStore((s) => s.playing)
  const [bar, setBar] = useState<number | null>(null)
  useEffect(() => {
    if (!playing) {
      setBar(null)
      return
    }
    let frame = requestAnimationFrame(function step() {
      const head = playhead()
      // The count-in, before bar 1, lights none.
      setBar(head && head.position.bar >= 0 ? head.position.bar : null)
      frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [playing])
  return bar
}
