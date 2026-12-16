import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_DEVICE_SETTINGS,
  TICKS_PER_BEAT,
  barTicks,
  clampBpm,
  deviceSettingsFrom,
  drawnMode,
  hasHits,
  loopLabel,
  newExercise,
  playedAsWritten,
  setBeat,
} from './index'

describe('ticks', () => {
  it('fit both a sixteenth and an eighth-note triplet in one beat', () => {
    expect(TICKS_PER_BEAT % 4).toBe(0)
    expect(TICKS_PER_BEAT % 3).toBe(0)
    expect(barTicks(4)).toBe(48)
  })
})

describe('clampBpm', () => {
  it('keeps tempos inside 30–300 BPM', () => {
    expect(clampBpm(80)).toBe(80)
    expect(clampBpm(12)).toBe(30)
    expect(clampBpm(400)).toBe(300)
    expect(clampBpm(92.6)).toBe(93)
    expect(clampBpm(Number.NaN)).toBe(30)
  })
})

describe('the core stays pure', () => {
  const forbidden = /from\s+['"](react|react-dom|zustand|idb|vexflow)(\/[^'"]*)?['"]|from\s+['"]\.\.\//

  it('imports nothing from React, the store, storage, notation or outside the core', () => {
    const dir = import.meta.dirname
    const sources = readdirSync(dir, { recursive: true, encoding: 'utf8' })
      .filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'))
    expect(sources.length).toBeGreaterThan(0)
    for (const file of sources) {
      expect(readFileSync(join(dir, file), 'utf8'), file).not.toMatch(forbidden)
    }
  })
})

describe('hasHits', () => {
  const empty = newExercise({ id: 'a', now: 0 })

  it('is false for an exercise of rests', () => {
    expect(hasHits(empty)).toBe(false)
  })

  it('is true with one kick note, or one snare note', () => {
    expect(hasHits({ ...empty, bars: setBeat(empty.bars, 'kick', 0, 2, 'x') })).toBe(true)
    expect(hasHits({ ...empty, bars: setBeat(empty.bars, 'snare', 0, 0, 'x') })).toBe(true)
  })
})

describe('the default device settings', () => {
  it('have both sidebars open', () => {
    expect(DEFAULT_DEVICE_SETTINGS).toMatchObject({ librarySidebarOpen: true, settingsSidebarOpen: true })
  })

  it('have no vim keys or figures panel (ADR 0009)', () => {
    expect(DEFAULT_DEVICE_SETTINGS).not.toHaveProperty('vimKeys')
    expect(DEFAULT_DEVICE_SETTINGS).not.toHaveProperty('figuresPanelOpen')
  })
})

describe('stored device settings', () => {
  it('show the notation as played unless the written version was chosen', () => {
    expect(DEFAULT_DEVICE_SETTINGS.notationShows).toBe('played')
    expect(deviceSettingsFrom({ countIn: false }).notationShows).toBe('played')
    expect(deviceSettingsFrom({ notationShows: 'written' }).notationShows).toBe('written')
    expect(deviceSettingsFrom({ notationShows: 'sideways' }).notationShows).toBe('played')
  })

  it('fall back to the defaults for any setting not stored', () => {
    expect(deviceSettingsFrom(undefined)).toEqual(DEFAULT_DEVICE_SETTINGS)
    expect(deviceSettingsFrom({ countIn: false })).toEqual({ ...DEFAULT_DEVICE_SETTINGS, countIn: false })
  })

  it("take the one exercise last open, from before the darbuka, as the kit's", () => {
    expect(deviceSettingsFrom({ lastOpenedId: 'triplets' })).toMatchObject({ lastOpenedId: 'triplets', lastOpenedIds: { 'drum-kit': 'triplets', darbuka: null } })
  })

  it("keep the exercise last open on each instrument, and drop one that isn't an id", () => {
    const lastOpenedIds = { 'drum-kit': 'triplets', darbuka: 'rhythm:malfuf' }
    expect(deviceSettingsFrom({ lastOpenedId: 'rhythm:malfuf', lastOpenedIds }).lastOpenedIds).toEqual(lastOpenedIds)
    expect(deviceSettingsFrom({ lastOpenedIds: { 'drum-kit': 4, darbuka: 'a', cajon: 'b' } }).lastOpenedIds).toEqual({ 'drum-kit': null, darbuka: 'a' })
    for (const damaged of [['a'], 'a', 7, null]) {
      expect(deviceSettingsFrom({ lastOpenedIds: damaged }).lastOpenedIds).toEqual({ 'drum-kit': null, darbuka: null })
    }
  })

  it('remembers folded Inspector sections per device', () => {
    expect(DEFAULT_DEVICE_SETTINGS.inspectorCollapsedSections).toEqual([])
    expect(deviceSettingsFrom({ inspectorCollapsedSections: ['Time', 'Playback'] }).inspectorCollapsedSections).toEqual(['Time', 'Playback'])
    expect(deviceSettingsFrom({ inspectorCollapsedSections: 'Time' }).inspectorCollapsedSections).toEqual([])
  })

  it("fold every rudiment family until one is opened, and drop a stored list that isn't one", () => {
    expect(DEFAULT_DEVICE_SETTINGS.openRudimentFamilies).toEqual([])
    expect(deviceSettingsFrom({ openRudimentFamilies: ['Diddles'] }).openRudimentFamilies).toEqual(['Diddles'])
    expect(deviceSettingsFrom({ openRudimentFamilies: 'Diddles' }).openRudimentFamilies).toEqual([])
  })

  it('drop a stored vim keys or figures panel setting', () => {
    const stored = { countIn: false, vimKeys: true, figuresPanelOpen: true }
    expect(deviceSettingsFrom(stored)).toEqual({ ...DEFAULT_DEVICE_SETTINGS, countIn: false })
  })

  it('keep a stored light or dark theme', () => {
    expect(deviceSettingsFrom({ theme: 'dark' }).theme).toBe('dark')
    expect(deviceSettingsFrom({ theme: 'light' }).theme).toBe('light')
  })

  it('drop the stored fold of the old General section in the settings sidebar, which is gone', () => {
    expect(deviceSettingsFrom({ settingsSectionOpen: false })).not.toHaveProperty('settingsSectionOpen')
  })

  it('ignore the removed editing mode settings from older device data', () => {
    const settings = deviceSettingsFrom({ editorCollapsed: true, practiceView: true })
    expect(settings).not.toHaveProperty('editorCollapsed')
    expect(settings).not.toHaveProperty('practiceView')
  })

  it('load settings stored before the click and groove could mute with both unmuted', () => {
    const device = deviceSettingsFrom({ exerciseMuted: true, clickVolume: 0.5 })
    expect(device).toMatchObject({ exerciseMuted: true, clickMuted: false, grooveMuted: false })
  })

  it('keep a stored muted click and groove', () => {
    expect(deviceSettingsFrom({ clickMuted: true, grooveMuted: true })).toMatchObject({ clickMuted: true, grooveMuted: true })
  })

  it('drop a stored setting that is no longer kept, such as the old welcome card’s', () => {
    expect(deviceSettingsFrom({ welcomeDismissed: true, countIn: false })).toEqual({ ...DEFAULT_DEVICE_SETTINGS, countIn: false })
  })

  it('fit the notation to the card unless that is switched off, and drop a stored fit that is not a yes or no', () => {
    expect(deviceSettingsFrom(undefined).fitNotation).toBe(true)
    expect(deviceSettingsFrom({ fitNotation: false }).fitNotation).toBe(false)
    expect(deviceSettingsFrom({ fitNotation: 'no' }).fitNotation).toBe(true)
  })

  it('show the beat count unless that is switched off, and drop a stored one that is not a yes or no', () => {
    expect(deviceSettingsFrom(undefined).beatCount).toBe(true)
    expect(deviceSettingsFrom({ beatCount: false }).beatCount).toBe(false)
    expect(deviceSettingsFrom({ beatCount: 1 }).beatCount).toBe(true)
  })

  it('flash on beat one in Stand view by default and remember a valid opt-out', () => {
    expect(deviceSettingsFrom(undefined).standFlash).toBe(true)
    expect(deviceSettingsFrom({ standFlash: false }).standFlash).toBe(false)
    expect(deviceSettingsFrom({ standFlash: 'false' }).standFlash).toBe(true)
  })

  it('drop any stored yes-or-no setting that is not a boolean', () => {
    expect(deviceSettingsFrom({ countIn: 0, clickMuted: 'true' })).toEqual(DEFAULT_DEVICE_SETTINGS)
  })

  it('drop a stored theme the app does not have', () => {
    expect(deviceSettingsFrom({ theme: 'sepia', countIn: false })).toEqual({ ...DEFAULT_DEVICE_SETTINGS, countIn: false })
  })
})

describe('the mode', () => {
  it('starts dark on a new device', () => {
    expect(DEFAULT_DEVICE_SETTINGS.theme).toBe('dark')
    expect(deviceSettingsFrom(undefined).theme).toBe('dark')
    expect(deviceSettingsFrom({}).theme).toBe('dark')
  })

  it('keeps a stored mode', () => {
    expect(deviceSettingsFrom({ theme: 'auto' }).theme).toBe('auto')
    expect(deviceSettingsFrom({ theme: 'light' }).theme).toBe('light')
    expect(deviceSettingsFrom({ theme: 'dark' }).theme).toBe('dark')
  })

  it('draw the mode set', () => {
    expect(drawnMode('dark', false)).toBe('dark')
    expect(drawnMode('light', true)).toBe('light')
  })

  it('follow the device in auto', () => {
    expect(drawnMode('auto', true)).toBe('dark')
    expect(drawnMode('auto', false)).toBe('light')
  })

  it('ignores a stored look, as there is one look now (ADR 0020)', () => {
    for (const look of ['warm', 'studio', 'riso']) {
      const settings = deviceSettingsFrom({ look, theme: 'light', countIn: false })
      expect(settings).toEqual({ ...DEFAULT_DEVICE_SETTINGS, theme: 'light', countIn: false })
      expect(settings).not.toHaveProperty('look')
    }
  })
})

describe('loopLabel', () => {
  it('reads all bars with no loop', () => {
    expect(loopLabel(null, 4)).toBe('All bars')
  })

  it('names one looped bar, counting from 1', () => {
    expect(loopLabel({ first: 1, last: 1 }, 4)).toBe('Bar 2')
  })

  it('names a looped range of bars', () => {
    expect(loopLabel({ first: 1, last: 2 }, 4)).toBe('Bars 2–3')
  })

  it('names only the bars the exercise still has', () => {
    expect(loopLabel({ first: 2, last: 5 }, 4)).toBe('Bars 3–4')
  })
})

describe('playedAsWritten', () => {
  const practice = newExercise({ id: 'e', now: 0 }).practice

  it('holds for a straight exercise with no pattern or feet', () => {
    expect(playedAsWritten(practice, '4/4')).toBe(true)
  })

  it('fails with a pattern, the bass drum or the hi-hat foot', () => {
    expect(playedAsWritten({ ...practice, pattern: 'ride' }, '4/4')).toBe(false)
    expect(playedAsWritten({ ...practice, bassDrum: 'feathered' }, '4/4')).toBe(false)
    expect(playedAsWritten({ ...practice, hihatFoot: 'twoAndFour' }, '4/4')).toBe(false)
  })

  it('fails with swing, except in compound time, where nothing is swung', () => {
    expect(playedAsWritten({ ...practice, swing: 2 / 3 }, '4/4')).toBe(false)
    expect(playedAsWritten({ ...practice, swing: 2 / 3 }, '6/8')).toBe(true)
    expect(playedAsWritten({ ...practice, swing: 2 / 3, hihatFoot: 'twoAndFour' }, '12/8')).toBe(false)
  })
})
