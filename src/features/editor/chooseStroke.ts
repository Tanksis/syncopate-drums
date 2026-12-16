import { useAppStore } from '@/app/store'
import type { StrokeChoice } from '@/core'
import { hearStroke } from '@/features/playback/transport'

/** Chooses what a tap on a step writes, from its button or its key. A stroke is heard, unless something is playing. */
export function chooseStroke(choice: StrokeChoice): void {
  useAppStore.getState().dispatch({ type: 'chooseStroke', choice })
  if (choice !== 'hold') hearStroke(choice)
}
