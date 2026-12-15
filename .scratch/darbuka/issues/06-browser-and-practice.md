# 06. Switch instruments, practise a rhythm and keep a copy

**Status:** ready-for-agent

**Blocked by:** [01](01-failed-saves.md), [04](04-darbuka-audio.md), [05](05-notation-and-strips.md)

Bring [Darbuka](../spec.md) into the existing Browser and Practice screen on desktop and phone. Follow [ADR 0019](../../../docs/adr/0019-clean-runs-kept-on-the-exercise.md) for clean runs. The layout, the instrument tabs and the Mix row are approved in the prototype at `536a59a`. Take the look from there, and the data, clock and player from 02–05.

## RED

- [ ] Start with a saved kit exercise and a pending tempo change. Through the app’s public actions switch to Darbuka, open Malfuf, copy it and return to Drum kit. After reload, assert the kit tempo survived and each instrument reopens its own last exercise. Only the copy and original kit exercise are stored.

## Switching

- [ ] Offer Drum kit and Darbuka at the top of the Browser and in phone navigation. Preserve existing kit first run and collections. Darbuka shows Library and Rhythms, opening Maqsum on first switch. On a phone, opening a rhythm returns to Practice.
- [ ] Stop playback, wait for pending saves ([01](01-failed-saves.md)), then switch. If a save fails, stay on the exercise with its edits and undo history and show 01's message. Clear undo, redo and clipboard only after a successful switch. With storage unavailable from the start, switch as normal. Switching never converts an exercise.
- [ ] Remember the last open exercise for each instrument on the device, and launch into the one open last of all. If it's gone, open that instrument's most recently opened exercise, or else Maqsum for darbuka and a new exercise for the kit.
- [ ] Keep one desktop shell mounted for both instruments. In matching modes (practising, read-only) the header, title, ruler, sheet, row under it and sidebars have the same rectangles before and after a switch, in both directions at 1440, 1280, 1024 and 900 px. An open Browser drawer stays open across a switch, and keyboard focus stays on the instrument control.
- [ ] Put the whole instrument behind one constant in the code. Off, it hides the switch, skips darbuka exercises at launch and keeps Export all complete. [08](08-release-checks.md) uses it for the recovery build.

## Library

- [ ] Filter counts, rows, search and bulk selections by instrument. Share one folder namespace and keep empty folders visible. Never let a filtered selection affect hidden exercises. Hide New from pattern for darbuka, and offer only 4/4 and 2/4 in the phone's meter filter.
- [ ] Before a folder is deleted, count its exercises for each instrument. Deleting it unfiles both and deletes none. Say that renaming it affects both.
- [ ] After deleting the open exercise, open another of the same instrument, as for a missing last exercise.
- [ ] Export all includes both instruments. An import leaves the Browser on the current instrument's Library and says how many arrived for each.
- [ ] Copy to Library opens a distinct, saved darbuka exercise with the original strokes and holds and the current practice settings. It starts with no clean runs and saves its own. Built-in tempo, lead and loop trials reset on reopen. Built-in clean runs stay on the device.

## Practice

- [ ] Play all four rhythms. Keep tempo presets, count-in, Click and Line controls, bar loops, lead, Call and response, and clean runs usable at both widths. Hide kit-only controls including feet, swing, sticking mode and kit notation choices. Restore the kit settings on return.
- [ ] Order the header's Mix row **Groove, Click, Line** on the kit and leave Groove out for darbuka, so Click and Line keep the same place and width on both (the owner, 15 December 2026). In the lists under the speaker and on the phone, Groove stays last, where leaving it out moves nothing. Record the order in [ADR 0020](../../../docs/adr/0020-one-console-layout-replaces-the-looks.md) and the **Mix** entry of [CONTEXT.md](../../../CONTEXT.md).
- [ ] Show the three stroke audition buttons with their assigned hands in the Inspector and phone Settings. Switching lead flips those labels without moving any note or changing a sample.
- [ ] Check keyboard and touch navigation, the collapsed Mix and Stand view. Changing screens still stops the other player. Show no Edit or New for darbuka until 07. Never open kit editing tools on a darbuka copy.
