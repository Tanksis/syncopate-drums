import { useLayoutEffect } from 'react'
import { useAppStore } from '@/app/store'
import { ChevronIcon } from '@/components/icons'
import { loopBars } from '@/core'
import { useFirstRun, WriteBarOne } from '@/features/library/FirstRun'
import { LinePeek } from '@/features/library/LinePeek'
import { useBook } from '@/features/library/useBook'

/** Whether Home has chosen Examples for a first visit, which it does once, so coming back keeps the drummer's own choice. */
let examplesChosen = false

/** The top of Home, above the open instrument's collections. `onPractice` drops Home to show the open exercise under it. With the phone sideways it's flatter, to leave the list room. */
export function HomeStart({ onPractice }: { onPractice?: () => void }) {
  const firstRun = useFirstRun()
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  useLayoutEffect(() => {
    if (!firstRun || examplesChosen) return
    examplesChosen = true
    setDeviceSettings({ libraryTab: 'examples' })
  }, [firstRun, setDeviceSettings])

  if (!firstRun) return <LastLine onPractice={onPractice} />
  return (
    <>
      <div className="flex flex-col gap-3 rounded-xl bg-soft p-4 min-[540px]:flex-row min-[540px]:items-center min-[540px]:px-3.5 min-[540px]:py-2.5">
        <div className="flex min-w-0 flex-1 flex-col gap-2 min-[540px]:gap-0.5">
          <h2 className="m-0 text-xl font-bold min-[540px]:text-lg">Write a line from your book</h2>
          <p className="m-0 text-sm text-mute">Tap squares in a grid. The notation writes itself, with the sticking underneath.</p>
        </div>
        <WriteBarOne home />
      </div>
      <p className="m-0 mt-1 px-1.5 font-semibold text-mute">Or hear what it does first</p>
    </>
  )
}

/**
 * The exercise already open: its first bars, then its name, with its tempo and loop as they are now.
 * All of it is one button, whose arrow points the way Home goes, down.
 */
function LastLine({ onPractice }: { onPractice?: () => void }) {
  const { name, practice, bars } = useAppStore((s) => s.editor.exercise)
  const book = useBook()
  const { first, last } = loopBars(practice.loopRange, bars.length)
  const loop = first === last ? first + 1 : `${first + 1}–${last + 1}`
  return (
    <button
      type="button"
      onClick={onPractice}
      className="group flex shrink-0 cursor-pointer touch-manipulation flex-col gap-3 border-0 bg-transparent px-1.5 pb-2 text-left min-[540px]:flex-row min-[540px]:items-center min-[540px]:pb-0"
    >
      <LinePeek className="h-26 w-full min-[540px]:h-16 min-[540px]:w-auto min-[540px]:flex-1" />
      <span className="flex items-center gap-3 min-[540px]:flex-1">
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="line-clamp-2 text-lg/snug font-semibold wrap-anywhere text-ink">{book === 'Example' ? name.replace(/^Example: /, '') : name}</span>
          <span className="text-sm wrap-anywhere text-mute tabular-nums">
            {book} · <span className="whitespace-nowrap">{practice.bpm} BPM</span> · <span className="whitespace-nowrap">loop {loop}</span>
          </span>
        </span>
        <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-soft text-ink group-active:bg-select [&>svg]:size-5">
          <span className="sr-only">Practice</span>
          <ChevronIcon />
        </span>
      </span>
    </button>
  )
}
