import { describe, expect, it } from 'vitest'
import { deleteFolderMessage, importedMessage } from './instrumentCounts'

const counts = (kit: number, darbuka: number) => ({ 'drum-kit': kit, darbuka })

describe('what an import took', () => {
  it('reads as it always has for a kit file on the kit', () => {
    expect(importedMessage(counts(1, 0), 'drum-kit')).toBe('Imported 1 exercise.')
    expect(importedMessage(counts(3, 0), 'drum-kit')).toBe('Imported 3 exercises.')
    expect(importedMessage(counts(0, 0), 'drum-kit')).toBe('Nothing new imported.')
    expect(importedMessage(counts(0, 0), 'darbuka')).toBe('Nothing new imported.')
  })

  it('says how many arrived for each instrument otherwise', () => {
    expect(importedMessage(counts(2, 1), 'drum-kit')).toBe('Imported 2 for Drum kit and 1 for Darbuka.')
    expect(importedMessage(counts(0, 1), 'drum-kit')).toBe('Imported 1 for Darbuka.')
    expect(importedMessage(counts(2, 0), 'darbuka')).toBe('Imported 2 for Drum kit.')
  })
})

describe('what deleting a folder does to its exercises', () => {
  it('reads as it always has without darbuka exercises', () => {
    expect(deleteFolderMessage(counts(0, 0))).toBe('It’s empty.')
    expect(deleteFolderMessage(counts(1, 0))).toBe('Its 1 exercise is kept, moved out of the folder.')
    expect(deleteFolderMessage(counts(3, 0))).toBe('Its 3 exercises are kept, moved out of the folder.')
  })

  it('counts those for each instrument, the hidden ones too', () => {
    expect(deleteFolderMessage(counts(2, 1))).toBe('Its 3 exercises, 2 for Drum kit and 1 for Darbuka, are kept, moved out of the folder.')
    expect(deleteFolderMessage(counts(0, 1))).toBe('Its 1 exercise for Darbuka is kept, moved out of the folder.')
  })
})
