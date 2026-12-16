import { darbukaEditor, useAppStore } from '@/app/store'
import { stepLabel } from '@/core'
import { BarButtons } from './BarButtons'

/** The top of the inspector while editing a darbuka exercise: the selected step and what's on it, then the bar's actions. */
export function StepInspector() {
  const { exercise, cursor } = useAppStore(darbukaEditor)
  return (
    <div className="flex flex-col gap-1 border-b border-line pb-2">
      <section aria-label="Selected step" className="flex flex-col px-1 py-2">
        <span className="text-[10px] tracking-wider text-mute uppercase">Selected step</span>
        <h2 className="m-0 text-[13px] font-semibold text-ink">{stepLabel(exercise, cursor)}</h2>
      </section>
      <section aria-label={`Bar ${cursor.bar + 1}`} className="flex flex-col gap-2 px-1 py-2">
        <h2 className="m-0 text-[13px] font-semibold text-ink">Bar {cursor.bar + 1}</h2>
        <BarButtons />
      </section>
    </div>
  )
}
