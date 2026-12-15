/** Each practice tool has a short explanation and an exercise to try at the kit. */
interface GuideEntry {
  title: string
  what: string
  why: string
  how: string
  tryIt: string
}

export const GUIDE = {
  callAndResponse: {
    title: 'Call and response',
    what: 'On LISTEN, the app plays the loop. On PLAY, the app goes silent for just as many bars while you play it back.',
    why: 'Practise remembering a phrase and keeping time without a click. Can you land on beat 1 when the loop comes back?',
    how: 'Start with a loop of one or two bars. Turn on Call and response under Playback in the Inspector or in the header on wide screens. On a phone, look beside Count-in in Settings. Press Play.',
    tryIt: 'In Examples, open jazz comping. Loop bar 1 in 4/4 at 120 BPM with Ride and Hi-hat foot on 2\u00a0&\u00a04. Mute Click and leave Line and Groove on. After any count-in, listen for two seconds, then play it back for two seconds.',
  },
  gap: {
    title: 'Gap',
    what: 'The Metronome alternates bars of click and silence. Every click drops out, even those between beats. The beat blocks keep moving.',
    why: 'Check your timing. Do you land on beat 1 with the click when it returns?',
    how: 'Turn on Gap beside Play. In More, set Bars on and Bars off under Trainer. Press Play to start with the click. Changes during playback take effect on the next available downbeat.',
    tryIt: 'In 4/4 at 120 BPM, choose one click per beat and one bar on, one off. Play along for four clicks, then keep playing through four silent beats. The next downbeat comes four seconds after the first. Try two bars each way.',
  },
} satisfies Record<string, GuideEntry>

export type GuideTopic = keyof typeof GUIDE
