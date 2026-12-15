import { describe, expect, it } from 'vitest'
import { importQuestion } from './importQuestion'

/** The question for a file with `others` exercises besides those already in the library. */
const ask = (total: number, replaceable: number, others = 0) => importQuestion({ total, replaceable }, total + others)

describe('the question an import asks', () => {
  it('offers all three choices alike when every one can be replaced', () => {
    expect(ask(1, 1)).toBe('It can replace the copy you have, be kept as a copy alongside, or be skipped.')
    expect(ask(3, 3, 1)).toBe(
      'They can replace the copies you have, be kept as copies alongside, or be skipped. The other exercise is imported either way.',
    )
    expect(ask(3, 3, 2)).toBe(
      'They can replace the copies you have, be kept as copies alongside, or be skipped. The other 2 exercises are imported either way.',
    )
  })

  it('says how many Replace replaces, and how many it keeps as copies and why, when only some can be', () => {
    expect(ask(5, 3)).toBe(
      "3 can replace the copies you have. The other 2 can't, because yours are for another instrument or from a newer version of the app, so Replace keeps them as copies. They can also all be kept as copies alongside, or be skipped.",
    )
    expect(ask(2, 1)).toBe(
      "1 can replace the copy you have. The other one can't, because yours is for another instrument or from a newer version of the app, so Replace keeps it as a copy. They can also both be kept as copies alongside, or be skipped.",
    )
    expect(ask(3, 2, 1)).toMatch(/or be skipped\. The rest of the file, 1 exercise, is imported either way\.$/)
    expect(ask(3, 1, 4)).toMatch(/or be skipped\. The rest of the file, 4 exercises, is imported either way\.$/)
  })

  it('offers no replacing, and says why, when none can be', () => {
    expect(ask(1, 0)).toBe(
      "It can be kept as a copy alongside, or be skipped. It can't replace the copy you have, which is for another instrument or from a newer version of the app.",
    )
    expect(ask(2, 0, 1)).toBe(
      "They can be kept as copies alongside, or be skipped. They can't replace the copies you have, which are for another instrument or from a newer version of the app. The other exercise is imported either way.",
    )
  })
})
