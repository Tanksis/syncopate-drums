// Starting, pausing and stopping playback: the engine plays the exercise or the metronome, one at a
// time, and the store records which is playing and where a pause resumes.

import { clampMetronomeBpm, isKitExercise, withLoopRange, type DarbukaStroke, type PlayPosition } from '@/core'
import { useAppStore } from '@/app/store'
import { audioInterrupted, cancelRamp, heardRampBpm, loadRecordings, pausePlayback, previewStroke, startPlayback, stopPlayback } from './engine'

/** Plays from the count-in, or stops if already playing. Call it from a click or key press. */
export function togglePlayback(): void {
  const { playing, setPlaying, setPaused } = useAppStore.getState()
  setPaused(undefined)
  if (playing) {
    stopPlayback()
    setPlaying(false)
    return
  }
  play('start')
}

/**
 * Pauses, or resumes where the pause left off. With nothing paused in the open exercise, plays
 * from the count-in. Call it from a click or key press.
 */
export function togglePause(): void {
  const { playing, paused, editor, setPlaying, setPaused } = useAppStore.getState()
  if (playing) {
    const position = pausePlayback()
    setPlaying(false)
    setPaused(position && { exerciseId: editor.exercise.id, position })
    return
  }
  setPaused(undefined)
  play(paused?.exerciseId === editor.exercise.id ? paused.position : 'start')
}

/** Stops the exercise if it is playing, as leaving the Practice screen does. A pause is kept, to resume from. */
export function stopExercise(): void {
  const { playing, setPlaying } = useAppStore.getState()
  if (!playing) return
  stopPlayback()
  setPlaying(false)
}

// An exercise never carries on into one for another instrument: the engine has only loaded the first one's
// recordings. It stops as the change is asked for, not once the saves it waits for are done.
useAppStore.subscribe((state, before) => {
  const asked = state.switching && !before.switching
  if (asked || state.editor.exercise.instrument !== before.editor.exercise.instrument) stopExercise()
})

/**
 * Loads the darbuka's recordings, if they aren't yet, and records how it went for
 * `DarbukaSoundsMessage`, whose Try again this is. Playing or auditioning a stroke loads them too.
 */
export async function loadDarbukaSounds(): Promise<void> {
  const { darbukaSounds, setDarbukaSounds } = useAppStore.getState()
  if (darbukaSounds === 'failed') setDarbukaSounds('retrying')
  try {
    await loadRecordings('darbuka')
    setDarbukaSounds('ok')
  } catch (error) {
    console.error(error)
    setDarbukaSounds('failed')
  }
}

/**
 * Plays one darbuka stroke, when it is auditioned or picked in the editor: at the Line's volume, and
 * silent with the Line muted or anything playing. Call it from a click or key press.
 */
export function hearStroke(stroke: DarbukaStroke): void {
  previewStroke(stroke, useAppStore.getState().device).catch((error: unknown) => console.error(error))
  void loadDarbukaSounds()
}

/** The tempo to nudge or drag from, including the hold after Ramp is turned off. */
export function currentMetronomeBpm(): number {
  return heardRampBpm() ?? useAppStore.getState().device.metronome.bpm
}

/**
 * Commit a manual change for this device and take over at the next unscheduled tick. During a run it
 * switches Ramp off; while stopped it only sets where the next run starts.
 */
export function setManualMetronomeBpm(value: number, dragging = false): void {
  const bpm = clampMetronomeBpm(value)
  if (bpm === currentMetronomeBpm()) return
  cancelRamp(bpm)
  const { metronomePlaying, setMetronome } = useAppStore.getState()
  setMetronome(metronomePlaying ? { bpm, ramp: false } : { bpm }, { dragging })
}

/** Plays the metronome from its first beat, stopping an exercise that is playing, or stops it if already playing. */
export function toggleMetronome(): void {
  const { metronomePlaying, setPlaying, setMetronomePlaying } = useAppStore.getState()
  if (metronomePlaying) {
    stopPlayback()
    setMetronomePlaying(false)
    return
  }
  setPlaying(false)
  setMetronomePlaying(true)
  startPlayback(() => ({ kind: 'metronome', metronome: useAppStore.getState().device.metronome })).catch((error: unknown) => {
    console.error(error)
    setMetronomePlaying(false)
  })
}

/**
 * Plays the open exercise, stopping the metronome if it is playing. While editing, it loops the bar
 * being edited (the cursor's, read as it plays, so going to another bar loops that one), with no
 * response after it.
 */
function play(from: PlayPosition | 'start'): void {
  const { editor, setPlaying, setMetronomePlaying } = useAppStore.getState()
  setMetronomePlaying(false)
  setPlaying(true)
  startPlayback(() => {
    const { editor, device, editing } = useAppStore.getState()
    const { exercise, cursor } = editor
    if (!editing) return { kind: 'exercise', exercise, device }
    return {
      kind: 'exercise',
      exercise: withLoopRange(exercise, { first: cursor.bar, last: cursor.bar }),
      device: { ...device, callAndResponse: false },
    }
  }, from).catch((error: unknown) => {
    console.error(error)
    setPlaying(false)
  })
  if (!isKitExercise(editor.exercise)) void loadDarbukaSounds()
}

/** How long after the page shows again the audio has to come back by itself. */
const RESUME_GRACE_MS = 1000

/**
 * Coming back to the app (on iOS) can leave the audio stopped by the system while the transport
 * still shows it playing: then it is stopped, so Play starts it afresh. Call it once at launch.
 */
export function stopWhenAudioInterrupted(): void {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return
    setTimeout(() => {
      if (!audioInterrupted()) return
      stopPlayback()
      const { setPlaying, setMetronomePlaying } = useAppStore.getState()
      setPlaying(false)
      setMetronomePlaying(false)
    }, RESUME_GRACE_MS)
  })
}
