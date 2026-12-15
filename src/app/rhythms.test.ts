import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CleanRun, DeviceSettings, Exercise } from '@/core'
import { DEFAULT_DEVICE_SETTINGS, newExercise, rhythmExercises } from '@/core'
import type { AppStorage } from './repository'
import { cleanRunsOf, launchApp, useAppStore } from './store'

/** What the device holds, in place of IndexedDB, which Node hasn't got. */
const held = vi.hoisted(() => ({
  exercises: new Map<string, unknown>(),
  device: undefined as unknown,
  runs: {} as Record<string, { bpm: number; at: number }[]>,
}))

vi.mock('./repository', () => ({
  openStorage: async (): Promise<AppStorage> => ({
    exercises: {
      list: async () => [...held.exercises.values()] as Exercise[],
      listStored: async () => [...held.exercises.values()] as Exercise[],
      get: async (id) => held.exercises.get(id) as Exercise | undefined,
      put: async (exercise) => void held.exercises.set(exercise.id, exercise),
      putMany: async (exercises) => exercises.forEach((e) => held.exercises.set(e.id, e)),
      deleteMany: async (ids) => ids.forEach((id) => held.exercises.delete(id)),
    },
    folders: { list: async () => [], put: async () => {}, delete: async () => {} },
    device: {
      load: async () => held.device as DeviceSettings,
      save: async (device) => void (held.device = device),
    },
    builtInCleanRuns: { all: async () => held.runs, put: async (id, runs) => void (held.runs[id] = runs) },
  }),
}))

const kit = { ...newExercise({ id: 'kit', now: 1 }), name: 'p.38 #2' }
const maqsum = rhythmExercises()[0]

beforeEach(async () => {
  held.exercises = new Map([[kit.id, kit]])
  const device: DeviceSettings = { ...DEFAULT_DEVICE_SETTINGS, lastOpenedId: maqsum.id, lastOpenedIds: { 'drum-kit': 'kit', darbuka: maqsum.id } }
  held.device = device
  held.runs = {}
  await launchApp()
})

describe('the rhythms', () => {
  it('open at launch when one was the exercise last open, on the tab that lists them', () => {
    const { editor, saving, device } = useAppStore.getState()
    expect(saving).toBe(true)
    expect(editor.exercise).toMatchObject({ id: maqsum.id, instrument: 'darbuka' })
    expect(device.libraryTab).toBe('rhythms')
  })

  it('open over a kit exercise too, as the switch does', async () => {
    const { openExercise, switchInstrument, saveNow } = useAppStore.getState()
    await switchInstrument('drum-kit')
    expect(useAppStore.getState().editor.exercise.id).toBe('kit')
    openExercise(rhythmExercises()[1].id)
    await saveNow()
    await vi.waitFor(() => expect(useAppStore.getState().editor.exercise.id).toBe(rhythmExercises()[1].id))
  })

  it('keep their names', () => {
    useAppStore.getState().renameExercise(maqsum.id, 'Mine')
    expect(rhythmExercises()[0].name).toBe('Maqsum')
    expect([...held.exercises.keys()]).toEqual(['kit'])
  })

  it('are never stored by an import, though the rest of its file is', async () => {
    const copy = { ...maqsum, id: 'copy' }
    expect(await useAppStore.getState().importExercises([maqsum, copy], [], 'replace')).toEqual({ 'drum-kit': 0, darbuka: 1 })
    expect(await useAppStore.getState().importExercises([maqsum], [], 'keepBoth')).toEqual({ 'drum-kit': 0, darbuka: 0 })
    expect([...held.exercises.keys()]).toEqual(['kit', 'copy'])
    expect(useAppStore.getState().library.map((e) => e.id)).toEqual(['copy', 'kit'])
  })

  it('read their clean runs from the device, not from the exercise', () => {
    const runs: CleanRun[] = [{ bpm: 96, at: 5 }]
    expect(cleanRunsOf({ builtInCleanRuns: { [maqsum.id]: runs } }, maqsum)).toBe(runs)
    expect(cleanRunsOf({ builtInCleanRuns: {} }, { ...maqsum, cleanRuns: runs })).toEqual([])
  })
})
