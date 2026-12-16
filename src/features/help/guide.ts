import { DARBUKA_ENABLED } from '@/app/darbuka'

export const GUIDE_SCREENS = ['Practice', 'Metronome'] as const

/** Each practice tool has a short explanation and an exercise to try. */
interface GuideEntry {
  title: string
  /** The screen it's on. */
  screen: (typeof GUIDE_SCREENS)[number]
  what: string
  why: string
  how: string
  tryLabel?: string
  tryIt: string
}

const darbuka: GuideEntry = {
  title: 'Darbuka',
  screen: 'Practice',
  what: 'Use your right hand for D (Dum) in the centre and T (Tek) on the rim. Play K (Ka) on the rim with your left. Swap hands for a left lead. On a drum kit line, K means kick.',
  why: 'Open Darbuka → Rhythms → Maqsum. Listen for five strokes at 90 BPM. Can you fill the space at the start of beat 2 without moving the next Tek?',
  how: 'Choose Copy to Library to edit a copy. Choose Ka and tap the first step of beat 2. Choose Hold and tap the next step, marked “e”. The Ka becomes an eighth note and the Tek stays on the & of 2. Choose Done editing, turn on Call and response and press Play. Listen for one bar, then play it back over one silent bar.',
  tryLabel: 'Try Malfuf in 2/4.',
  tryIt: 'Open Malfuf in Rhythms. Turn off Call and response and turn on Click. Count one bar of eight sixteenths in groups of 3 + 3 + 2. Play Dum on step 1 and Tek on steps 4 and 7. Land the next Dum with the first click of the next bar.',
}

export const GUIDE: Record<string, GuideEntry> = {
  callAndResponse: {
    title: 'Call and response',
    screen: 'Practice',
    what: 'On LISTEN, the app plays the loop. On PLAY, the app goes silent for just as many bars while you play it back.',
    why: 'Practice remembering a phrase and keeping time without a click. Can you land on beat 1 when the loop comes back?',
    how: 'Start with a loop of one or two bars. Turn on Call and response in Settings, under Playback. On a phone, it’s beside Count-in. Press Play.',
    tryIt: 'In Examples, open jazz comping. Loop bar 1 in 4/4 at 120 BPM with Ride and Hi-hat foot on 2\u00a0&\u00a04. Mute Click and leave Line and Groove on. After any count-in, listen for two seconds, then play it back for two seconds.',
  },
  ...(DARBUKA_ENABLED && { darbuka }),
  gap: {
    title: 'Gap',
    screen: 'Metronome',
    what: 'The Metronome alternates bars of click and silence. Every click drops out, even those between beats. The beat blocks keep moving.',
    why: 'Check your timing. Do you land on beat 1 with the click when it returns?',
    how: 'Turn on Gap beside Play. Open Metronome settings (More on desktop) and set Bars on and Bars off under Trainer. Press Play to start with the click. Changes during playback take effect on the next available downbeat.',
    tryIt: 'In 4/4 at 120 BPM, choose one click per beat and one bar on, one off. Play along for four clicks, then keep playing through four silent beats. The next downbeat comes four seconds after the first. Try two bars each way.',
  },
  ramp: {
    title: 'Ramp',
    screen: 'Metronome',
    what: 'The Metronome speeds up in steps and holds at your target. Stop returns to your starting tempo.',
    why: 'Build speed without taking your hands off the sticks. Keep each increase small enough to stay relaxed.',
    how: 'Set the starting tempo, then open Metronome settings (More on desktop) and turn on Ramp under Trainer. Choose how many BPM to Add, how often in bars (Every) and the Target BPM. Changing the tempo by hand while it plays turns Ramp off and saves the new start.',
    tryIt: 'Start at 92 BPM. Add 5 every 4 bars up to 105. You’ll hear 92, 97, 102 and 105. Try Gap with one bar on and one off. Silent bars count too. If a step falls in silence, it waits for the click to return.',
  },
}
