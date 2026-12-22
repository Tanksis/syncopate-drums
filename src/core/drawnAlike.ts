import type { Exercise } from './model'

/**
 * Whether two versions of an exercise would be drawn the same. A tempo, a normal tempo, a name,
 * a folder, the time last opened and the clean runs don't change the notation, so a change to
 * one of them keeps the drawing; anything else (bars, time signature, sticking, lead hand, id, or
 * a practice loop, pattern, bass drum, hi-hat foot or swing) counts as a different drawing.
 */
export function drawnAlike(a: Exercise, b: Exercise): boolean {
  const drawn = ({ name: _n, lastOpened: _l, folderId: _f, cleanRuns: _c, practice: _p, ...rest }: Exercise) => rest as Record<string, unknown>
  const practice = ({ bpm: _b, normalBpm: _n, ...rest }: Exercise['practice']) => rest as Record<string, unknown>
  const same = (x: Record<string, unknown>, y: Record<string, unknown>) => [...new Set([...Object.keys(x), ...Object.keys(y)])].every((key) => x[key] === y[key])
  return same(drawn(a), drawn(b)) && same(practice(a.practice), practice(b.practice))
}
