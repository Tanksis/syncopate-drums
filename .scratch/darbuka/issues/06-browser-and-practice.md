# 06. Switch instruments, practise a rhythm and keep a copy

**Status:** done (on `feature/darbuka-mode`, PR #223, 2026-12-15)

**Blocked by:** [01](01-failed-saves.md), [04](04-darbuka-audio.md), [05](05-notation-and-strips.md)

Bring [Darbuka](../spec.md) into the existing Browser and Practice screen on desktop and phone. Follow [ADR 0019](../../../docs/adr/0019-clean-runs-kept-on-the-exercise.md) for clean runs. The layout, the instrument tabs and the Mix row are approved in the prototype at `536a59a`. Take the look from there, and the data, clock and player from 02–05.

## RED

- [x] Start with a saved kit exercise and a pending tempo change. Through the app’s public actions switch to Darbuka, open Malfuf, copy it and return to Drum kit. After reload, assert the kit tempo survived and each instrument reopens its own last exercise. Only the copy and original kit exercise are stored.

## Switching

- [x] Offer Drum kit and Darbuka at the top of the Browser and in phone navigation. Preserve existing kit first run and collections. Darbuka shows Library and Rhythms, opening Maqsum on first switch. On a phone, opening a rhythm returns to Practice.
- [x] Stop playback, wait for pending saves ([01](01-failed-saves.md)), then switch. If a save fails, stay on the exercise with its edits and undo history and show 01's message. Clear undo, redo and clipboard only after a successful switch. With storage unavailable from the start, switch as normal. Switching never converts an exercise.
- [x] Remember the last open exercise for each instrument on the device, and launch into the one open last of all. If it's gone, open that instrument's most recently opened exercise, or else Maqsum for darbuka and a new exercise for the kit.
- [x] Keep one desktop shell mounted for both instruments. In matching modes (practising, read-only) the header, title, ruler, sheet, row under it and sidebars have the same rectangles before and after a switch, in both directions at 1440, 1280, 1024 and 900 px. An open Browser drawer stays open across a switch, and keyboard focus stays on the instrument control.
- [x] Put the whole instrument behind one constant in the code. Off, it hides the switch, skips darbuka exercises at launch and keeps Export all complete. [08](08-release-checks.md) uses it for the recovery build.

## Library

- [x] Filter counts, rows, search and bulk selections by instrument. Share one folder namespace and keep empty folders visible. Never let a filtered selection affect hidden exercises. Hide New from pattern for darbuka, and offer only 4/4 and 2/4 in the phone's meter filter.
- [x] Before a folder is deleted, count its exercises for each instrument. Deleting it unfiles both and deletes none. Say that renaming it affects both.
- [x] After deleting the open exercise, open another of the same instrument, as for a missing last exercise.
- [x] Export all includes both instruments. An import leaves the Browser on the current instrument's Library and says how many arrived for each.
- [x] Copy to Library opens a distinct, saved darbuka exercise with the original strokes and holds and the current practice settings. It starts with no clean runs and saves its own. Built-in tempo, lead and loop trials reset on reopen. Built-in clean runs stay on the device.

## Practice

- [x] Play all four rhythms. Keep tempo presets, count-in, Click and Line controls, bar loops, lead, Call and response, and clean runs usable at both widths. Hide kit-only controls including feet, swing, sticking mode and kit notation choices. Restore the kit settings on return.
- [x] Order the header's Mix row **Groove, Click, Line** on the kit and leave Groove out for darbuka, so Click and Line keep the same place and width on both (the owner, 15 December 2026). In the lists under the speaker and on the phone, Groove stays last, where leaving it out moves nothing. Record the order in [ADR 0020](../../../docs/adr/0020-one-console-layout-replaces-the-looks.md) and the **Mix** entry of [CONTEXT.md](../../../CONTEXT.md).
- [x] Show the three stroke audition buttons with their assigned hands in the Inspector and phone Settings. Switching lead flips those labels without moving any note or changing a sample.
- [x] Check keyboard and touch navigation, the collapsed Mix and Stand view. Changing screens still stops the other player. Show no Edit or New for darbuka until 07. Never open kit editing tools on a darbuka copy.

## Comments

For 07:
- `dispatch` ignores everything but `moveTo` on a darbuka copy, and `setEditing`, `createExercise` and `createFromPattern` refuse the darbuka.
- Edit's place is kept by an invisible button in `EditModeButton` (`App.tsx`) and `PhonePracticeHeader`. `editable` in `PhoneDesk` gates the swipe, the sideways Edit button and the sheet.
- `kit` in `Browser.tsx` hides New and the empty Library's New exercise.
- `kitEditor(state)` throws on a darbuka exercise, so the kit's editor and settings can't act on one.
- Changing the lead on a copy can't be undone yet. "Copy to Library to edit" already shows on a rhythm.

For 08: `DARBUKA_ENABLED` in `src/app/darbuka.ts` is the constant that hides the instrument.

Where the ticket was silent:
- The last exercise open on each instrument is the device setting `lastOpenedIds`.
- Asking for anything else while a switch waits for its saves takes the switch's place.
- The rename note shows only for a folder that holds the other instrument's exercises, and floats.
- An import or a folder deletion that only involves the kit keeps its old wording.
- On a phone, tapping the exercise that's already open closes the Exercises panel, on the kit too. The panel shows a failed save at its foot.
- The stroke buttons say why they're silent when Line is muted or something plays.

The read-only notice still takes its own row, so going from your own exercise to a rhythm moves the sheet, as it does for the kit's examples.

Not tested: a real phone, Safari or a screen reader.
