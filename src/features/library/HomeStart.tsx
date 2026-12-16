import { useLayoutEffect } from 'react'
import { useAppStore } from '@/app/store'
import { loopBars } from '@/core'
import { useFirstRun, WriteBarOne } from '@/features/library/FirstRun'
import { useBook } from '@/features/library/useBook'

/** Whether Home has chosen Examples for a first visit, which it does once, so coming back keeps the drummer's own choice. */
let examplesChosen = false

/** The top of Home, above the open instrument's collections. With the phone sideways it's flatter, to leave the cards room. */
export function HomeStart() {
  const firstRun = useFirstRun()
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  useLayoutEffect(() => {
    if (!firstRun || examplesChosen) return
    examplesChosen = true
    setDeviceSettings({ libraryTab: 'examples' })
  }, [firstRun, setDeviceSettings])

  if (!firstRun) return <CarryOn />
  return (
    <>
      <div className="flex flex-col gap-3 rounded-xl border border-edge bg-card p-4 min-[540px]:flex-row min-[540px]:items-center min-[540px]:px-3.5 min-[540px]:py-2.5">
        <div className="flex min-w-0 flex-1 flex-col gap-2 min-[540px]:gap-0.5">
          <h2 className="m-0 text-xl font-bold min-[540px]:text-lg">Write a line from your book</h2>
          <p className="m-0 text-sm text-mute">Tap squares in a grid. The notation writes itself, with the sticking underneath.</p>
        </div>
        <WriteBarOne home />
      </div>
      <p className="m-0 mt-1 font-semibold text-mute">Or hear what it does first</p>
    </>
  )
}

/** The exercise already open, with its tempo and loop as they are now. */
function CarryOn() {
  const { name, practice, bars } = useAppStore((s) => s.editor.exercise)
  const book = useBook()
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  const { first, last } = loopBars(practice.loopRange, bars.length)
  const loop = first === last ? first + 1 : `${first + 1}–${last + 1}`
  return (
    <button
      type="button"
      onClick={() => setDeviceSettings({ screen: 'practice' })}
      className="flex shrink-0 cursor-pointer touch-manipulation items-center gap-3 rounded-xl border border-edge bg-card p-3.5 text-left active:bg-hover min-[540px]:py-2"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 min-[540px]:flex-row min-[540px]:flex-wrap min-[540px]:items-baseline min-[540px]:gap-x-2">
        <span className="text-sm text-mute">Carry on</span>
        <span className="line-clamp-2 text-lg/snug font-semibold wrap-anywhere text-ink">{name}</span>
        <span className="text-sm wrap-anywhere text-mute tabular-nums min-[540px]:basis-full">
          {book} · <span className="whitespace-nowrap">{practice.bpm} BPM</span> · <span className="whitespace-nowrap">loop {loop}</span>
        </span>
      </span>
      <span className="flex h-11 shrink-0 items-center rounded-lg bg-accent px-5 font-semibold text-on-accent">Practice</span>
    </button>
  )
}
