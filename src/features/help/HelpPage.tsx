import { TitleBar } from '@/app/TitleBar'
import type { ReactNode } from 'react'
import { useId, useState } from 'react'
import { DARBUKA_ENABLED } from '@/app/darbuka'
import { IN_DESKTOP_APP, WEBSITE } from '@/app/desktop'
import { APP_BUILD, feedbackUrl } from '@/app/feedback'
import { usePhoneWindow } from '@/app/useMediaQuery'
import { Button } from '@/components/Button'
import { headingFace } from '@/components/PanelHeading'
import { FullScreenHeading } from '@/components/Sidebar'
import { TabStrip } from '@/components/TabStrip'
import { useModalDialog } from '@/components/useModalDialog'
import { CloseIcon } from '@/components/icons'
import type { KeyHelpGroup } from '@/features/editor/keyHelp'
import { KEY_HELP } from '@/features/editor/keyHelp'
import { KeyGroups } from '@/features/editor/CheatSheet'
import { METRONOME_KEY_HELP } from '@/features/metronome/useMetronomeKeys'
import { GUIDE, GUIDE_SCREENS } from './guide'

/** The drum kit editor and Metronome keys. */
const KEYS: KeyHelpGroup[] = [...KEY_HELP, METRONOME_KEY_HELP]

/** The steps to a first exercise and the way to practice it, on a phone and on the desktop. */
const QUICK_START: { title: string; desktop: string; phone: string }[] = [
  {
    title: 'Make an exercise',
    desktop: 'Under Collections on the left, choose Library, press + and choose New.',
    phone: 'On Home, tap Write bar 1 on your first visit. For another exercise, choose Library, tap + New and choose New.',
  },
  {
    title: 'Enter the hits',
    desktop: 'Press Edit under the notation, then click the squares in the bar editor under the notation: the top row is the snare, the bottom row the kick. A click adds a hit, inside a held note too. Clicking a hit selects it, so you can change it in the settings on the right; clicking it again, or Delete, removes it. Drag a note along to change how long it’s written. Type a sticking such as RLRK and press Fill bar to write the whole bar. Done editing closes it.',
    phone: 'On Practice, press Edit if the editor is closed. Tap the squares in the top row for the snare and the bottom row for the kick. Tap a hit to see its options under the squares (beside Play bar when sideways): an accent, a ghost note, a flam, a drag or the other hand. Tap it again to remove it. Each beat’s menu changes it between 16ths and triplets. Swipe across the squares for the next bar, or tap a bar in the notation or its number above. Drag a note along to hold it longer. On the darbuka, choose Dum, Tek, Ka or Hold under the steps, then tap the steps. Play bar at the foot repeats the bar you’re editing, with the squares lighting up as they sound. Your loop stays as you set it. The back arrow at the top closes the editor.',
  },
  {
    title: 'Press play',
    desktop: 'Press ▶ in the header, or Ctrl+Space, and play along. The panel beside it shows where you are, the tempo and the meter (or the loop). Press − or + beside the tempo, or click it and type, to change it. Mix turns the click, your line and the groove on and off; the speaker beside them opens their volumes. Space pauses and resumes. The app opens ready to practice; press Edit under the notation when you want to change your exercise.',
    phone: 'Press ▶ in the bar at the foot of the screen, and play along.',
  },
  {
    title: 'Loop a hard bar',
    desktop: 'Click the bar on the bar ruler over the sheet, or drag across several (a double-click loops all bars again). Raise the BPM as it comes clean, and log it with Played it clean under the sheet.',
    phone: 'Tap Loop in the panel with Play and choose the bar. Raise the BPM as it comes clean. Tap the line under the exercise’s name, or the trophy at the left when sideways, to log a clean run.',
  },
]

/**
 * Running text's measure and wrap: about 65 to 70 characters a line however wide the dialog (set in em,
 * as this face's ch is wider than its average letter), without a lone word on the last. The keys use
 * the whole width.
 */
const PROSE = 'max-w-[32em] text-pretty'

/** The app's words, worded from `CONTEXT.md`. */
const WORDS: [word: string, meaning: string][] = [
  ['Exercise', 'A run of bars practiced as one unit, such as one numbered line from a method book.'],
  ['Bar', 'One measure of an exercise. In 4/4 a bar has four quarter-note beats. In 2/4 it has two.'],
  ['Snare row', 'The notes played on the snare with the hands: the bar editor’s top row.'],
  ['Kick row', 'The notes played on the bass drum with the feet: the bottom row. Each beat is on sixteenths or triplets, for both rows.'],
  [
    'Sticking',
    'The hand, R or L, under each snare note, and K under a kick no hand plays with. Natural ties each hand to a place in the beat, so the hands keep moving through rests; Alternate swaps hands on every note; Off shows none. While editing, click a hand on the staff to swap it.',
  ],
  ['Groove', 'Drum-set parts played and written with the exercise: a pattern on the hands, such as the jazz ride, and the feet under it.'],
  ['Bass drum', 'Off, or feathered: played softly on every beat, with any pattern or none.'],
  ['Hi-hat foot', 'The hi-hat pedal played under every bar: on 1, on the beats, 2 & 4 or the &s, with any pattern or none.'],
  ['Swing', 'How long the first eighth of each beat is: Straight (50%), Triplet (66.7%), Dotted (75%), or a Custom amount between. It eases toward straight as the tempo rises, and written triplets never swing.'],
  ['Loop', 'The bars that repeat as you play, all of them unless you choose: drag across the bar ruler over the sheet, or click one bar on it; a double-click there loops all bars again. A click on a bar number over the staff loops that bar too; Shift+click extends. On a phone, tap Loop under Play.'],
  ['Call and response', 'The app plays the looped bars, then stays silent for as many while you play them back. LISTEN means the app is playing. PLAY means you take your turn.'],
  ['Gap', 'On the Metronome, alternate bars of click and silence to check your timing. Choose the lengths under Trainer in Metronome settings (More on desktop).'],
  ['Ramp', 'On the Metronome, raise the tempo every few bars and hold at a target. Set Add, Every and Target under Trainer in Metronome settings (More on desktop).'],
  ['Count-in', 'One bar of click before the exercise starts, turned on and off under Playback in Settings.'],
  ['Editing', 'Edit opens the bar editor under the notation. On a phone the notation is one long line that follows you from bar to bar. On the desktop it stays open across exercises. Built-ins hide it until you open one of your own or choose Copy to edit. Done editing (on a phone, the back arrow), Esc or switching to the Metronome ends editing.'],
]

const PHONE_WORDS: [word: string, meaning: string][] = [
  ['Home', 'Tap Home, or swipe right from Practice or Metronome. Swipe back to return. An exercise stops once Home is fully open, and the Metronome keeps going. Choose an exercise to open it on Practice. At the top is the last exercise on this instrument, with its first bars, book, tempo and loop. Tap anywhere on it to practice. On your first visit, tap Write bar 1 or try one of the Examples.'],
  ['Instrument switch', 'Tap the Drum kit or Darbuka icon at the top of Home to reopen that instrument’s last exercise. If an edit can’t be saved, you stay on the current instrument.'],
  ['Appearance', 'Tap the half-shaded circle beside Help on Home. Choose Light or Dark, or choose Auto to follow your phone. The choice applies to all three screens.'],
  ['Display', 'At the foot of Practice’s Settings, choose whether to show the beat count and whether Stand view flashes on beat 1.'],
  ['Tab bar', 'Home, Practice and Metronome at the foot of the phone. Turn it sideways and they’re on the left, with clean runs on Practice and the screen’s settings at the foot. Home then fits more cards to a row.'],
  ['Browser', 'On Home, choose Library for your own exercises, Rudiments or Examples on Drum kit, or Rhythms on Darbuka. A dot marks the collection with the open exercise. The instrument switch, Appearance and Help stay in view as you scroll on Home. Home keeps your place on each instrument until the app reloads.'],
  ['Library', 'Search by name. Tap Filter to choose a book or time signature, put recent exercises first or clear the filters. To rename or delete a folder, choose it under Book. Deleting a folder keeps its exercises.'],
  ['+ New', 'Start an exercise or make a folder. On Drum kit you can also start from a sticking pattern. On Darbuka choose the time signature for the new exercise.'],
  ['⋯', 'Import a file or export all your exercises. To work on a few, tap Select and tick them, then tap Move to, Duplicate, Export or Delete at the foot. Cancel goes back to Home. You can also duplicate or delete the open exercise from here.'],
  ['Screen', 'A fresh tab opens on Home. If your phone reloads this tab, you return to the screen you were on. If the browser blocks session storage, you start on Home.'],
]

const TABS = [
  { id: 'overview', name: 'Overview' },
  { id: 'guide', name: 'Guide' },
] as const

/**
 * Help, in two tabs: the Overview of the app, and the Guide to its practice tools. A dialog-sized panel on the
 * desktop, which Escape, ✕ or a click outside closes; on a phone it fills the screen, closed by its back arrow.
 */
export function HelpPage({ onClose }: { onClose: () => void }) {
  const phone = usePhoneWindow()
  const modal = useModalDialog(onClose)
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('overview')
  const id = useId()
  return (
    <dialog
      {...modal}
      aria-label="Help"
      className={`border-line p-0 text-ink backdrop:bg-shade/30 ${
        phone
          ? `m-0 h-dvh max-h-none bg-bg w-full max-w-none border-0 pr-[var(--safe-right)] pb-[env(safe-area-inset-bottom)] pl-[var(--safe-left)] ${IN_DESKTOP_APP ? 'pt-11' : 'pt-[env(safe-area-inset-top)]'}`
          : IN_DESKTOP_APP
            ? 'top-11 m-auto h-[min(44rem,calc(100dvh-4rem))] w-[42rem] rounded-lg border bg-panel shadow-popover'
            : 'm-auto bg-panel h-[min(44rem,calc(100dvh-4rem))] w-[42rem] max-w-[calc(100vw-2rem)] rounded-lg border shadow-popover'
      }`}
    >
      <div className="flex h-full flex-col">
        {phone ? (
          <FullScreenHeading name="Help" back="Home" onBack={onClose} />
        ) : (
          <div className="flex items-center justify-between gap-2 px-5 pt-3 pb-1">
            <h2 className="m-0 text-xl font-bold">Help</h2>
            <Button variant="ghost" icon aria-label="Close help" title="Close (Esc)" onClick={onClose}>
              <CloseIcon />
            </Button>
          </div>
        )}
        <TabStrip id={id} label="Help sections" tabs={TABS} tab={tab} onChange={setTab} phone={phone} className={phone ? 'mx-2.5' : 'gap-6 px-5'} />
        {/* Keyed by its tab, so each opens at its top. */}
        <div
          key={tab}
          role="tabpanel"
          id={`${id}-panel`}
          aria-labelledby={`${id}-${tab}`}
          tabIndex={0}
          className={`flex min-h-0 flex-1 flex-col gap-6 overflow-auto -outline-offset-2 ${phone ? 'touch-pan-y px-4 pt-3 pb-6 [mask-image:linear-gradient(to_top,transparent,black_1.5rem)]' : 'px-5 py-4'}`}
        >
          {tab === 'guide' ? <Guide /> : <Overview phone={phone} />}
        </div>
      </div>
      {IN_DESKTOP_APP && <TitleBar modal />}
    </dialog>
  )
}

/** A quick start, the keys (not on a phone, which has none), the app's words, and what the app is. */
function Overview({ phone }: { phone: boolean }) {
  return (
    <>
      <Section title="Quick start">
        {DARBUKA_ENABLED && (
          <p className={`m-0 ${PROSE}`}>These steps are for Drum kit. For a first lesson on Darbuka, open Guide → Practice.</p>
        )}
        <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
          {QUICK_START.map((step, i) => (
            <li key={step.title} className="flex gap-3">
              <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent/10 font-bold text-accent">
                {i + 1}
              </span>
              <p className={`m-0 ${PROSE}`}>
                <span className="font-semibold">{step.title}.</span> <span className="text-mute">{phone ? step.phone : step.desktop}</span>
              </p>
            </li>
          ))}
        </ol>
      </Section>

      {!phone && (
        <Section title="Keys">
          {DARBUKA_ENABLED && (
            <p className={`m-0 ${PROSE}`}>
              On Darbuka, press D, T, K or - to choose Dum, Tek, Ka or Hold. Move with the arrows and press Enter to write. Press ? in either editor for its keys. The list below covers Drum kit and Metronome.
            </p>
          )}
          <div className="text-xs">
            <KeyGroups groups={KEYS} level={4} />
          </div>
        </Section>
      )}

      <Section title="Words">
        <dl className="m-0 flex flex-col gap-2">
          {(phone ? [...PHONE_WORDS, ...WORDS] : WORDS).map(([word, meaning]) => (
            <div key={word}>
              <dt className="font-semibold">{word}</dt>
              <dd className={`m-0 text-mute ${PROSE}`}>{meaning}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title="About">
        <p className={`m-0 ${PROSE}`}>Syncopate! is a drum practice tool: write rhythm exercises, see the sticking under them, add a groove, and play along with a click.</p>
        <p className={`m-0 ${PROSE}`}>
          Something wrong, or an idea?{' '}
          <a
            href={feedbackUrl(APP_BUILD)}
            target="_blank"
            rel="noopener"
            className="rounded-sm font-semibold text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
          >
            Send feedback
          </a>
          <span className="text-mute">{IN_DESKTOP_APP ? ': a short form, opened in your browser' : ': a short form, opened in a new tab'} with this version filled in.</span>
        </p>
        {DARBUKA_ENABLED && (
          <p className={`m-0 text-mute ${PROSE}`}>
            Darbuka sounds from FreePats World Percussion, recorded by Xavimart, Gonzalo and Roberto (CC0 1.0). The two rim sounds cue Tek and Ka. The recordings don’t identify the hands.{' '}
            <a
              href={`${IN_DESKTOP_APP ? WEBSITE : import.meta.env.BASE_URL}darbuka/CREDITS.txt`}
              target="_blank"
              rel="noopener"
              className="rounded-sm font-semibold text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
            >
              Audio credits
            </a>
          </p>
        )}
        <p className="m-0 text-xs text-mute tabular-nums">Version {APP_BUILD}</p>
      </Section>
    </>
  )
}

/** What each practice tool is for, how to use it and an exercise to try, under the screen it's on. */
function Guide() {
  return GUIDE_SCREENS.map((screen) => (
    <Section key={screen} title={screen}>
      {Object.values(GUIDE)
        .filter((item) => item.screen === screen)
        .map((item) => (
          <article key={item.title} className={`flex flex-col gap-2 not-first-of-type:mt-3 ${PROSE}`}>
            <h4 className="m-0 text-lg font-semibold">{item.title}</h4>
            <p className="m-0">{item.what}</p>
            <p className="m-0 text-mute">{item.why}</p>
            <p className="m-0 text-mute"><strong className="font-semibold text-ink">How to use it. </strong>{item.how}</p>
            <p className="m-0 text-mute"><strong className="font-semibold text-ink">{item.tryLabel ?? 'Try it at the kit.'} </strong>{item.tryIt}</p>
          </article>
        ))}
    </Section>
  ))
}

/** One part of the page, under a heading in the heading face. */
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-2.5">
      <h3 className={`m-0 text-[13px] text-balance text-ink ${headingFace}`}>{title}</h3>
      {children}
    </section>
  )
}
