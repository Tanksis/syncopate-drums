import { useState } from 'react'
import { useAppStore } from '@/app/store'
import { exerciseToOpenOn, hasHits, isBuiltIn, isKitExercise } from '@/core'

/**
 * A tinted line over the beat cards while the drummer's own exercise has no hits, saying how to add
 * one. Never on a built-in exercise. It goes with the first hit but keeps its room, empty, while the
 * exercise stays open, so the beat cards and the notation don't jump; an exercise opened with hits
 * has no room for it. `tap` says "Tap" for a touch screen.
 *
 * On a darbuka exercise it's never shown, but it has its room, for the darbuka's editor to fill, if
 * the kit exercise a switch would open has no hits; and room there was before a switch stays. So
 * switching instrument moves nothing.
 */
export function EditorHint({ tap = false }: { tap?: boolean }) {
  const { id, instrument } = useAppStore((s) => s.editor.exercise)
  const kit = instrument === 'drum-kit'
  const needed = useAppStore(({ editor: { exercise }, library, device }) => {
    const onKit = isKitExercise(exercise) ? exercise : exerciseToOpenOn('drum-kit', library, device.lastOpenedIds['drum-kit'])
    // With none, a new one opens, which is empty.
    return onKit === null || (isKitExercise(onKit) && !hasHits(onKit) && !isBuiltIn(onKit.id))
  })
  const shown = kit && needed
  // Whether the open exercise has had room for it.
  const [room, setRoom] = useState({ id, instrument, kept: needed })
  const kept = needed || (room.kept && (room.id === id || room.instrument !== instrument))
  if (room.id !== id || room.kept !== kept) setRoom({ id, instrument, kept })
  if (!kept) return null
  return (
    <p aria-hidden={!shown || undefined} className={`m-0 flex items-baseline gap-2 rounded-md bg-accent-tint px-3 py-1.5 text-sm ${shown ? '' : 'invisible'}`}>
      <span aria-hidden className="text-accent">
        ↓
      </span>
      {tap ? 'Tap' : 'Click'} a square to add a hit: the top row is the snare, the bottom row the kick.
    </p>
  )
}
