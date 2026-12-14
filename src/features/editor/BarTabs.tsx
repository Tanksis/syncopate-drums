import type { ReactNode } from 'react'
import { useEffect, useRef } from 'react'
import { useAppStore } from '@/app/store'
import { keepFocus } from '@/components/keepFocus'
import { Menu } from '@/components/Menu'
import { inLoopRange, isBuiltIn } from '@/core'

/**
 * A tab for each bar, the cursor's lit, the selection and loop range shaded as on the beat strip's
 * bar: a click goes to that bar, which the beat strip then shows (without taking a selection
 * along), as do ‹ and ›. The + adds a bar of rests at the end and goes to it; a built-in exercise, which
 * can't be changed, has none. `large` tabs, on a phone, are big enough for a finger and take a row
 * of their own: the numbered tabs scroll sideways between ‹ and ›, keeping the cursor's tab in view.
 */
export function BarTabs({ large = false }: { large?: boolean }) {
  const barCount = useAppStore((s) => s.editor.exercise.bars.length)
  const builtIn = useAppStore((s) => isBuiltIn(s.editor.exercise.id))
  const current = useAppStore((s) => s.editor.cursor.bar)
  const selection = useAppStore((s) => s.editor.selection)
  const loopRange = useAppStore((s) => s.editor.exercise.practice.loopRange)
  const dispatch = useAppStore((s) => s.dispatch)
  const isSelected = (bar: number) => selection !== null && bar >= selection.first && bar <= selection.last
  const goTo = (bar: number) => dispatch({ type: 'moveTo', bar, beat: 0 })
  const currentTab = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (large) currentTab.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [large, current, barCount])
  const tab = `cursor-pointer border font-semibold ${large ? 'h-10 min-w-10 rounded-lg px-2 text-sm' : 'min-w-7 rounded-md px-1.5 py-0.5 text-xs'}`
  return (
    <div aria-label="Bars" className={`flex items-center gap-1 ${large ? 'w-full min-w-0' : 'flex-wrap'}`}>
      {!large && <span className="mr-1 text-xs text-mute">Bar</span>}
      <StepButton large={large} label="Previous bar" disabled={current === 0} onClick={() => goTo(current - 1)}>
        ‹
      </StepButton>
      <Scroller sideways={large}>
        {Array.from({ length: barCount }, (_, bar) => {
          const look =
            bar === current
              ? 'border-accent bg-select text-ink ring-1 ring-accent'
              : isSelected(bar)
                ? 'border-accent bg-select text-ink'
                : inLoopRange(loopRange, bar)
                  ? 'border-loop bg-loop-band text-loop-ink'
                  : 'border-edge bg-card text-mute hover:text-accent'
          return (
            <button
              key={bar}
              ref={bar === current ? currentTab : undefined}
              type="button"
              aria-label={`Go to bar ${bar + 1}`}
              aria-current={bar === current || undefined}
              title={`Bar ${bar + 1}`}
              tabIndex={-1}
              // Keep focus off the button, so the editor's keys still work after a click.
              onMouseDown={keepFocus}
              onClick={() => goTo(bar)}
              className={`${tab} shrink-0 ${look}`}
            >
              {bar + 1}
            </button>
          )
        })}
      </Scroller>
      <StepButton large={large} label="Next bar" disabled={current === barCount - 1} onClick={() => goTo(current + 1)}>
        ›
      </StepButton>
      {!builtIn && (
        <button
          type="button"
          aria-label="Add a bar at the end"
          title="Add a bar at the end (Ctrl+Enter adds one after the cursor bar)"
          tabIndex={-1}
          onMouseDown={keepFocus}
          onClick={() => {
            goTo(barCount - 1)
            dispatch({ type: 'addBar' })
          }}
          className={`${tab} shrink-0 border-dashed border-edge bg-card text-mute hover:text-accent`}
        >
          +
        </button>
      )}
    </div>
  )
}

/** The most bars the phone's row shows as dots; past it, "3 / 12" opens a list of them. */
export const MAX_BAR_DOTS = 6

/**
 * The phone's bars, in the row at the foot of the editor sheet: a dot for each, which goes to that
 * bar, the cursor's a dot in the accent, the selection's and the loop range's shaded as their tabs
 * would be. The beat cards above swipe between bars too. A dashed + adds a bar of rests at the end
 * and goes to it, as the tabs' + does; a built-in exercise has none. Past MAX_BAR_DOTS bars, "3 / 12" stands
 * in for the dots and opens a list of the bars to go to.
 */
export function BarDots() {
  const barCount = useAppStore((s) => s.editor.exercise.bars.length)
  const builtIn = useAppStore((s) => isBuiltIn(s.editor.exercise.id))
  const current = useAppStore((s) => s.editor.cursor.bar)
  const selection = useAppStore((s) => s.editor.selection)
  const loopRange = useAppStore((s) => s.editor.exercise.practice.loopRange)
  const dispatch = useAppStore((s) => s.dispatch)
  const goTo = (bar: number) => dispatch({ type: 'moveTo', bar, beat: 0 })
  const isSelected = (bar: number) => selection !== null && bar >= selection.first && bar <= selection.last
  const dot = (bar: number) =>
    bar === current
      ? 'w-4 bg-accent'
      : isSelected(bar)
        ? 'w-2 bg-select ring-[1.5px] ring-accent'
        : inLoopRange(loopRange, bar)
          ? 'w-2 bg-loop-band ring-[1.5px] ring-loop'
          : 'w-2 bg-edge/55'
  return (
    <div aria-label="Bars" className="flex min-w-0 flex-1 items-center justify-center">
      {barCount > MAX_BAR_DOTS ? (
        <Menu
          label={`Bar ${current + 1} of ${barCount}. Choose a bar`}
          large
          align="left"
          icon={`${current + 1} / ${barCount}`}
          buttonClassName="flex h-9 cursor-pointer touch-manipulation items-center rounded-md border border-edge bg-card px-3 text-sm font-semibold text-ink tabular-nums"
          items={Array.from({ length: barCount }, (_, bar) => ({
            label: `Bar ${bar + 1}`,
            hint: inLoopRange(loopRange, bar) ? 'looped' : undefined,
            checked: bar === current,
            onSelect: () => goTo(bar),
          }))}
        />
      ) : (
        Array.from({ length: barCount }, (_, bar) => (
          <button
            key={bar}
            type="button"
            aria-label={`Go to bar ${bar + 1}${inLoopRange(loopRange, bar) ? ', in the loop' : ''}`}
            aria-current={bar === current || undefined}
            title={`Bar ${bar + 1}`}
            tabIndex={-1}
            onMouseDown={keepFocus}
            onClick={() => goTo(bar)}
            className="flex h-11 w-5 shrink-0 cursor-pointer touch-manipulation items-center justify-center"
          >
            <span aria-hidden className={`h-2 rounded-full transition-[width] ${dot(bar)}`} />
          </button>
        ))
      )}
      {!builtIn && (
        <button
          type="button"
          aria-label="Add a bar at the end"
          title="Add a bar at the end"
          tabIndex={-1}
          onMouseDown={keepFocus}
          onClick={() => {
            goTo(barCount - 1)
            dispatch({ type: 'addBar' })
          }}
          className="ml-1.5 flex size-7 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-md border border-dashed border-edge text-sm/none text-mute hover:text-accent"
        >
          +
        </button>
      )}
    </div>
  )
}

/** The numbered tabs: in a sideways-scrolling line where `sideways`, or left in the row's wrap. */
function Scroller({ sideways, children }: { sideways: boolean; children: ReactNode }) {
  if (!sideways) return children
  return <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto [scrollbar-width:none]">{children}</div>
}

/** ‹ or ›: to the bar before or after the cursor's. Small, its 32 px reach into the gaps beside it, so the glyph sits where it would. */
function StepButton({
  large,
  label,
  disabled,
  onClick,
  children,
}: {
  large: boolean
  label: string
  disabled: boolean
  onClick: () => void
  children: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      tabIndex={-1}
      // Keep focus off the button, so the editor's keys still work after a click.
      onMouseDown={keepFocus}
      onClick={onClick}
      className={`cursor-pointer rounded-md text-mute hover:text-accent disabled:cursor-default disabled:opacity-30 disabled:hover:text-mute ${
        large ? 'h-11 min-w-11 shrink-0 text-2xl/none' : '-mx-1.5 h-8 w-8 shrink-0 text-sm/none'
      }`}
    >
      {children}
    </button>
  )
}
