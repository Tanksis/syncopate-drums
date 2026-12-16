import type { ReactNode } from 'react'

/** A 16 × 16 line icon, stroked in the text colour so it follows hover, disabled and the theme. */
function Icon({ strokeWidth = 1.5, children }: { strokeWidth?: number; children: ReactNode }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

/** A plus sign. */
export const PlusIcon = () => (
  <Icon>
    <path d="M8 3v10M3 8h10" />
  </Icon>
)

/** A magnifying glass. */
export const SearchIcon = () => (
  <Icon>
    <circle cx="6.5" cy="6.5" r="4.5" />
    <path d="m10 10 4 4" />
  </Icon>
)

/** Two overlapping sheets. */
export const DuplicateIcon = () => (
  <Icon>
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
    <path d="M10.5 3.5V3A1.5 1.5 0 0 0 9 1.5H4A1.5 1.5 0 0 0 2.5 3v5A1.5 1.5 0 0 0 4 9.5h.5" />
  </Icon>
)

/** A bin. */
export const TrashIcon = () => (
  <Icon>
    <path d="M2.5 4h11M6.5 4V2.5h3V4M4 4l.7 9a1 1 0 0 0 1 .9h4.6a1 1 0 0 0 1-.9L12 4M6.75 6.5v5M9.25 6.5v5" />
  </Icon>
)

/** A curved arrow back: undo. */
export const UndoIcon = () => (
  <Icon>
    <path d="M5.6 2.4L2.4 5.6l3.2 3.2M2.4 5.6h7.2a4 4 0 0 1 0 8H8" />
  </Icon>
)

/** A curved arrow on: redo. */
export const RedoIcon = () => (
  <Icon>
    <path d="M10.4 2.4l3.2 3.2-3.2 3.2M13.6 5.6H6.4a4 4 0 0 0 0 8H8" />
  </Icon>
)

/** Three dots in a row. */
export const MoreIcon = () => (
  <Icon>
    <circle cx="3.5" cy="8" r="0.9" fill="currentColor" />
    <circle cx="8" cy="8" r="0.9" fill="currentColor" />
    <circle cx="12.5" cy="8" r="0.9" fill="currentColor" />
  </Icon>
)

/** A chevron pointing down; rotate it for the other ways. */
export const ChevronIcon = () => (
  <Icon>
    <path d="M4 6l4 4 4-4" />
  </Icon>
)

/** A minus sign. */
export const MinusIcon = () => (
  <Icon>
    <path d="M3 8h10" />
  </Icon>
)

/** Two arrows chasing each other round: a loop. */
export const LoopIcon = () => (
  <Icon>
    <path d="M3 9V7a3 3 0 0 1 3-3h7M11 2l2 2-2 2M13 7v2a3 3 0 0 1-3 3H3M5 14l-2-2 2-2" />
  </Icon>
)

/** Three lines: a menu, the phone's list of exercises. */
export const MenuIcon = () => (
  <Icon>
    <path d="M2.5 4h11M2.5 8h11M2.5 12h11" />
  </Icon>
)

/** A question mark, drawn thinner than the other icons: help. */
export const HelpIcon = () => (
  <Icon strokeWidth={1.25}>
    <path d="M5 5.25a3 3 0 1 1 4.3 2.7C8.5 8.33 8 8.95 8 9.8v.7" />
    <circle cx="8" cy="13.25" r=".55" fill="currentColor" stroke="none" />
  </Icon>
)

/** Two sliders: settings. */
export const SettingsIcon = () => (
  <Icon>
    <path d="M2 5h12M2 11h12" />
    <circle cx="6" cy="5" r="1.8" fill="currentColor" />
    <circle cx="10.5" cy="11" r="1.8" fill="currentColor" />
  </Icon>
)

/** A circle half shaded, light and dark: the app's appearance. */
export const AppearanceIcon = () => (
  <Icon>
    <circle cx="8" cy="8" r="6" />
    <path d="M8 2a6 6 0 0 0 0 12z" fill="currentColor" />
  </Icon>
)

/** A speaker sounding: a layer that plays. */
export const SpeakerIcon = () => (
  <Icon>
    <path d="M2.5 6h2.5l3.5-3v10L5 10H2.5zM11 5.5a3.5 3.5 0 0 1 0 5M12.8 3.5a6 6 0 0 1 0 9" />
  </Icon>
)

/** A speaker crossed out: a muted layer. */
export const SpeakerMutedIcon = () => (
  <Icon>
    <path d="M2.5 6h2.5l3.5-3v10L5 10H2.5zM11 6l3.5 4M14.5 6L11 10" />
  </Icon>
)

/** A pencil: rename. */
export const PencilIcon = () => (
  <Icon>
    <path d="M10.5 2.5l3 3L6 13H3v-3z" />
    <path d="M9 4l3 3" />
  </Icon>
)

/** A cross: close or dismiss. */
export const CloseIcon = () => (
  <Icon>
    <path d="M4 4l8 8M12 4l-8 8" />
  </Icon>
)

/** A tick: a toggle that's on. */
export const CheckIcon = () => (
  <Icon>
    <path d="M3 8.5l3.2 3.2L13 4.8" />
  </Icon>
)

/** A trophy: the clean runs, a tempo played cleanly. */
export const TrophyIcon = () => (
  <Icon>
    <path d="M4.5 2h7v3.75a3.5 3.5 0 0 1-7 0zM4.5 3.5H2.5v.75A2.25 2.25 0 0 0 4.75 6.5M11.5 3.5h2v.75a2.25 2.25 0 0 1-2.25 2.25M8 9.25V12M5 14h6M6 12h4v2" />
  </Icon>
)

/** The phone's Home tab. */
export const HomeIcon = () => (
  <Icon>
    <path d="M2 7 8 2l6 5v7h-4v-4H6v4H2z" />
  </Icon>
)

/** A note on a staff: the Practice screen. */
export const PracticeIcon = () => (
  <Icon>
    <path d="M1.5 4h13M1.5 6.5h13M1.5 9h13M1.5 11.5h13M7.4 9V3" />
    <circle cx="6" cy="9" r="1.4" fill="currentColor" />
  </Icon>
)

/** A metronome with its arm swung over: the Metronome screen. */
export const MetronomeIcon = () => (
  <Icon>
    <path d="M5.5 1.5h5l3 13h-11zM8 11.5l3-7" />
  </Icon>
)

/** The metronome crossed out: the click off. */
export const MetronomeOffIcon = () => (
  <Icon>
    <path d="M5.5 1.5h5l3 13h-11zM8 11.5l3-7M1.5 1.5l13 13" />
  </Icon>
)

/** Books on a shelf, one leaning: the drummer's own Library. */
export const LibraryIcon = () => (
  <Icon>
    <path d="M2.5 2.5h3v11h-3zM6.5 2.5h3v11h-3zM10.4 3.4l2.6-.7 2.6 10-2.6.7z" />
  </Icon>
)

/** Two crossed drumsticks, tips up: the Rudiments. */
export const SticksIcon = () => (
  <Icon>
    <path d="M3 14L12.2 3.8M13 14L3.8 3.8" />
    <circle cx="12.7" cy="3.2" r="1" fill="currentColor" />
    <circle cx="3.3" cy="3.2" r="1" fill="currentColor" />
  </Icon>
)

/** A light bulb: the Examples, ideas to start from. */
export const BulbIcon = () => (
  <Icon>
    <path d="M6 12.25h4M6.5 14.5h3M8 1.5a4.5 4.5 0 0 0-2.5 8.25V10.5h5V9.75A4.5 4.5 0 0 0 8 1.5z" />
  </Icon>
)

/** An instrument's icon, on a finer grid than the others' for its detail. */
function InstrumentIcon({ children }: { children: ReactNode }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  )
}

/** A bass drum on its legs, with two toms and two cymbals. */
export const DrumKitIcon = () => (
  <InstrumentIcon>
    <circle cx="12" cy="15.5" r="5.7" />
    <path d="M4.3 7.5h6v3M19.7 7.5h-6v3M1.5 5.7l6-2m-3 1v8.7m12-9.7 6 2m-3-1v8.7M2 14h4.4m11.2 0H22M4 14v5l-2 2m18-7v5l2 2M8 20l-1 1.5M16 20l1 1.5" />
  </InstrumentIcon>
)

/** A goblet drum: the Darbuka, and its Rhythms. */
export const DarbukaIcon = () => (
  <InstrumentIcon>
    <ellipse cx="12" cy="5" rx="6.8" ry="2.5" />
    <path d="M5.2 5c0 4.2 1.6 6.1 3.8 8.1 1.3 1.3.5 4.6-1.2 7.4 2.5 1.4 5.9 1.4 8.4 0-1.7-2.8-2.5-6.1-1.2-7.4C17.2 11.1 18.8 9.2 18.8 5M6.1 9.3c3.2 1.7 8.6 1.7 11.8 0M9 18.3q3 1.2 6 0" />
  </InstrumentIcon>
)
