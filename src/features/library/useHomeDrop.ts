import type { CSSProperties, RefObject } from 'react'
import { useCallback, useEffect, useState } from 'react'
import { useAppStore } from '@/app/store'
import { usePullDown } from '@/components/usePullDown'
import { SLIDE_MS } from '@/components/useSlide'
import { useFirstRun } from '@/features/library/FirstRun'

/** How far down, in px, the list is when the top of Home has faded out, and then when Practice has faded in. One after the other, so two lines of notation never show through each other. */
const TOP_GONE = 70
const PRACTICE_IN = 160

const moves = 'ease-out group-data-held/home:transition-none motion-reduce:transition-none'
/** The top of Home, which stays where it is and fades as the list goes down. */
export const homeTopClass = `[opacity:var(--home-top,1)] transition-opacity duration-[90ms] ${moves}`
/** The ground behind it, which fades after it to show Practice. */
export const homeGroundClass = `bg-bg [opacity:var(--home-ground,1)] transition-opacity delay-[70ms] duration-[150ms] ${moves}`
/** Home's list, which goes down past the foot. The classes need `props` from `useHomeDrop` on an ancestor. */
export const homeListClass = `[translate:0_var(--home-drop,0px)] transition-[translate] duration-[220ms] ${moves}`

/**
 * Dragging Home down into Practice, on a phone. With Home's `scroller` at its top, pulling it down
 * slides the list off the foot while the line above it fades into the open exercise on Practice, under
 * it. Past a little way it goes on by itself, and a shorter pull goes back. `practice` does the same
 * without a finger. While `open` is false, or `enabled` (no exercises being selected), nothing pulls.
 *
 * `pulled` is true from the start of a pull until Home has gone or is back: Practice must be the screen
 * under it. `dropped` is true once it has left downwards, until it next opens or a finger is
 * `swipingIn` from the side, so it needn't slide away.
 * While either is, it's `uncovered`: what's under it shows, so it has no ground of its own.
 */
export function useHomeDrop(scroller: RefObject<HTMLElement | null>, { open, enabled, swipingIn }: { open: boolean; enabled: boolean; swipingIn: boolean }) {
  const setDeviceSettings = useAppStore((s) => s.setDeviceSettings)
  // On a first visit there's no line to go to yet.
  const firstRun = useFirstRun()
  const [dropped, setDropped] = useState(false)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setDropped(false)
  }
  // A swipe brings it back from the side before it opens.
  if (swipingIn && dropped) setDropped(false)
  const practice = useCallback(() => {
    setDropped(true)
    setDeviceSettings({ screen: 'practice' })
  }, [setDeviceSettings])
  const pull = usePullDown(scroller, open && enabled && !firstRun ? practice : undefined)

  const held = pull > 0
  // Still uncovered while a short pull goes back.
  const [settling, setSettling] = useState(false)
  if (held && !settling) setSettling(true)
  useEffect(() => {
    if (held || !settling) return
    const timer = window.setTimeout(() => setSettling(false), SLIDE_MS)
    return () => window.clearTimeout(timer)
  }, [held, settling])

  const style = (
    dropped
      ? { '--home-top': 0, '--home-ground': 0, '--home-drop': '100dvh' }
      : held
        ? {
            '--home-top': Math.max(0, 1 - pull / TOP_GONE),
            '--home-ground': Math.min(1, Math.max(0, (PRACTICE_IN - pull) / (PRACTICE_IN - TOP_GONE))),
            '--home-drop': `${pull}px`,
          }
        : {}
  ) as CSSProperties
  const pulled = held || settling
  return { props: { style, 'data-held': held || undefined }, pulled, dropped, uncovered: pulled || dropped, practice }
}
