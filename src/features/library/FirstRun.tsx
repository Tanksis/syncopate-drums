import { useLayoutEffect, useRef } from 'react'
import { useAppStore } from '@/app/store'
import { usePhoneWindow } from '@/app/useMediaQuery'
import { Button } from '@/components/Button'
import { exampleExercises, isKitExercise, isUnchangedNew } from '@/core'

/**
 * Whether the drummer is on their first visit to the kit: the open exercise is the Untitled one launch
 * made, untouched, and the library holds nothing else for the kit. Writing a note, or opening anything, ends it.
 */
export function useFirstRun(): boolean {
  return useAppStore(
    ({ editing, editor: { exercise }, library }) =>
      !editing && isKitExercise(exercise) && isUnchangedNew(exercise) && library.every((e) => e.id === exercise.id || !isKitExercise(e)),
  )
}

/** Start at the first beat, from Home or the sheet. */
export function WriteBarOne({ home = false }: { home?: boolean }) {
  const phone = usePhoneWindow()
  const setEditing = useAppStore((s) => s.setEditing)
  const dispatch = useAppStore((s) => s.dispatch)
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  return (
    <Button
      variant="primary"
      size="lg"
      className={home ? 'w-full min-[540px]:w-auto min-[540px]:px-5 border-accent! bg-accent! text-on-accent!' : phone ? 'border-transparent!' : 'border-accent! bg-accent! text-on-accent!'}
      onClick={() => {
        if (home) setDeviceSettings({ screen: 'practice' })
        dispatch({ type: 'moveTo', bar: 0, beat: 0 })
        setEditing(true)
      }}
    >
      Write bar 1
    </Button>
  )
}

/**
 * The first visit's sheet (ADR 0020): four empty bars, faded, under "Write a line from your book",
 * a line of help, and Write bar 1, which starts editing on bar 1. It covers the sheet it sits on
 * (its parent, positioned). On a short screen, a phone held sideways, the bars and the help go, and what's left scrolls if it still doesn't fit. `examples` adds the example links under it, on a phone, where there's
 * no strip under the sheet for them; what scrolls there fades at the foot.
 */
export function FirstRunSheet({ examples = false }: { examples?: boolean }) {
  const firstRun = useFirstRun()
  const phone = usePhoneWindow()
  if (!firstRun) return null
  return (
    <div data-sheet={phone ? undefined : ''} className="absolute inset-0 z-20 bg-paper text-ink">
      <div className={`flex h-full flex-col items-center gap-4 overflow-y-auto px-6 py-3 text-center [@media(max-height:420px)]:gap-3 ${phone ? '[mask-image:linear-gradient(to_top,transparent,black_0.75rem)]' : ''}`}>
        {/* Centred, or from the top when it doesn't fit, so none of it is out of reach. */}
        <div aria-hidden className="mt-auto" />
        <EmptyBars phone={phone} />
        <h2 className="m-0 text-xl font-bold">Write a line from your book</h2>
        <p className="m-0 max-w-md text-mute [@media(max-height:420px)]:hidden">{phone ? 'Tap' : 'Click'} a square in the grid to add a hit. The notation writes itself as you go, with the sticking underneath.</p>
        <WriteBarOne />
        {examples && <ExampleLinks phone className="flex-wrap justify-center" />}
        <div aria-hidden className="mb-auto" />
      </div>
    </div>
  )
}

/**
 * The examples, to hear what the app does first, each by its name without the "Example:" the
 * library lists it with. Under the sheet on a first visit, in the clean runs' place. A `phone`'s are
 * filled and big enough for a finger, and not blue, which there marks what's chosen or playing.
 * In a row of fixed height, a name that doesn't fit wraps out of sight whole, and is inert: out of the
 * Tab order and not read out.
 */
export function ExampleLinks({ phone = false, className = '' }: { phone?: boolean; className?: string }) {
  const openExercise = useAppStore((s) => s.openExercise)
  const row = useRef<HTMLParagraphElement>(null)
  useLayoutEffect(() => {
    const el = row.current!
    const fit = () => {
      for (const link of el.querySelectorAll('button')) link.inert = link.offsetTop - el.offsetTop >= el.clientHeight
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(el)
    void document.fonts.ready.then(fit)
    return () => observer.disconnect()
  }, [])
  return (
    <p ref={row} className={`m-0 flex shrink-0 items-center text-sm text-mute ${phone ? 'gap-1.5' : 'gap-x-3 gap-y-1'} ${className}`}>
      <span className={phone ? 'w-full' : 'contents'}>Or hear what it does first:</span>
      {exampleExercises().map((example) => (
        <button
          key={example.id}
          type="button"
          onClick={() => openExercise(example.id)}
          className={`cursor-pointer border-0 text-sm ${phone ? 'h-11 touch-manipulation rounded-md bg-soft px-3 text-ink active:bg-select' : 'bg-transparent p-0 text-accent underline-offset-2 hover:underline focus-visible:-outline-offset-2'}`}
        >
          {example.name.replace(/^Example: /, '')}
        </button>
      ))}
    </p>
  )
}

/** Four empty bars of a five-line staff, faded: the sheet the drummer is about to fill. */
function EmptyBars({ phone }: { phone: boolean }) {
  return (
    <div aria-hidden className={`flex w-full max-w-2xl shrink-0 opacity-30 [@media(max-height:420px)]:hidden ${phone ? '[@media(max-height:700px)]:hidden' : ''}`}>
      {[0, 1, 2, 3].map((bar) => (
        <div key={bar} className="flex h-10 flex-1 flex-col justify-between border-r border-ink first:border-l">
          {[0, 1, 2, 3, 4].map((line) => (
            <span key={line} className="h-px bg-ink" />
          ))}
        </div>
      ))}
    </div>
  )
}
