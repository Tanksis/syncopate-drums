import { describe, expect, it } from 'vitest'
import { DEFAULT_DEVICE_SETTINGS } from '@/core'
import { windowWidth, workstationLayout as layoutFor } from './workstation'

const workstationLayout = (screen: 'practice' | 'metronome', width: number, settings: typeof device) => layoutFor(screen, windowWidth(width), settings)

const device = DEFAULT_DEVICE_SETTINGS

describe('the Workstation layout', () => {
  it('docks both sidebars on Practice in a wide window, with the editor open and the notation fitted', () => {
    expect(workstationLayout('practice', 1440, device)).toEqual({ library: 'docked', settings: 'docked', growNotation: true })
  })

  it('makes the Practice settings a drawer at 1024 px and below, and leaves the library docked', () => {
    expect(workstationLayout('practice', 1025, device).settings).toBe('docked')
    expect(workstationLayout('practice', 1024, device)).toMatchObject({ library: 'docked', settings: 'drawer' })
  })

  it('makes both sidebars drawers below 1000 px', () => {
    expect(workstationLayout('practice', 999, device)).toMatchObject({ library: 'drawer', settings: 'drawer' })
  })

  it('hides the library on the Metronome, and keeps its settings docked down to 1000 px', () => {
    expect(workstationLayout('metronome', 1440, device)).toMatchObject({ library: 'hidden', settings: 'docked' })
    expect(workstationLayout('metronome', 1024, device)).toMatchObject({ library: 'hidden', settings: 'docked' })
    expect(workstationLayout('metronome', 999, device)).toMatchObject({ library: 'hidden', settings: 'drawer' })
  })

  it('lets Fit decide whether the notation grows', () => {
    expect(workstationLayout('practice', 1440, { ...device, fitNotation: false }).growNotation).toBe(false)
  })
})
