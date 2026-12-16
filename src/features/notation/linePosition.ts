// Where the phone's long line rests while editing (`NotationView`'s `sliding`), in bars: 1 is bar 2 in
// the middle of the view, 1.5 halfway on to bar 3. The bar pager under it sets this on every frame of a
// swipe, so it's kept outside React and the notation isn't drawn again.

let position = 0
const listeners = new Set<(position: number) => void>()

export const linePosition = () => position

export function setLinePosition(next: number) {
  if (next === position) return
  position = next
  listeners.forEach((listener) => listener(next))
}

/** Calls `listener` whenever the line moves, until the returned function is called. */
export function onLinePosition(listener: (position: number) => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
