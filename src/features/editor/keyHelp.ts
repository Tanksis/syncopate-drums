// The cheat sheet's list of keys. Keep it in step with the core's key maps (`commandForKey`, `noteKeyCommand`, `darbukaKeyCommand`).

export interface KeyHelpGroup {
  title: string
  keys: [keys: string, does: string][]
}

/** The keys both instruments' editors take. */
const BARS: KeyHelpGroup = {
  title: 'Bars',
  keys: [
    ['Shift+← →', 'select bars'],
    ['L', 'loop the bar or selection; again for all bars'],
    ['Ctrl+C  Ctrl+V', 'copy / paste over from the cursor bar'],
    ['Ctrl+Enter', 'add a bar after'],
    ['Ctrl+D', 'duplicate the bar'],
    ['Ctrl+Backspace', 'delete the bar or selection'],
    ['Ctrl+Z  Ctrl+Shift+Z', 'undo / redo'],
  ],
}
const APP: KeyHelpGroup = {
  title: 'App',
  keys: [
    ['Space', 'pause / resume'],
    ['Ctrl+Space', 'play from the count-in / stop'],
    ['Shift+Tab', 'into the controls'],
    ['Esc', 'leave editing'],
    ['?', 'show / hide the key sheet'],
  ],
}

/** Every key the kit's editor takes; notes are entered on the grid (ADR 0009). */
export const KEY_HELP: KeyHelpGroup[] = [
  {
    title: 'Move',
    keys: [
      ['← →', 'beat back / on'],
      ['↑ ↓  Ctrl+← →', 'bar back / on'],
      ['Home  End', 'start / end of the exercise'],
      ['Tab', 'snare row / kick row'],
    ],
  },
  {
    title: 'Edit',
    keys: [
      ['Backspace', 'rest, then step back (with no note selected)'],
      ['Delete', 'rest in place (with no note selected)'],
    ],
  },
  {
    title: 'Selected note',
    keys: [
      ['A  G', 'accent / ghost'],
      ['F  D', 'flam / drag'],
      ['O  Z', 'double / buzz'],
      ['H', 'hand: Auto, the other hand, Auto'],
      ['Delete  Backspace', 'remove the note'],
      ['← →  ↑ ↓', 'the note before / after, the other row'],
    ],
  },
  BARS,
  APP,
]

/** Every key the darbuka's editor takes. */
export const DARBUKA_KEY_HELP: KeyHelpGroup[] = [
  {
    title: 'Move',
    keys: [
      ['← →', 'step back / on'],
      ['↑ ↓  Ctrl+← →', 'bar back / on'],
      ['Home  End', 'start / end of the exercise'],
    ],
  },
  {
    title: 'Strokes',
    keys: [
      ['D  T  K', 'choose Dum / Tek / Ka'],
      ['-', 'choose Hold'],
      ['Enter', 'write it on the selected step, as a click does'],
      ['Delete  Backspace', 'clear the stroke and its hold'],
    ],
  },
  BARS,
  APP,
]
