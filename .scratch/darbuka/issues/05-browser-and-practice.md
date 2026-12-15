# 05. Switch instruments, practise a rhythm and keep a copy

**Status:** needs-triage

**Blocked by:** 03, 04

Bring [Darbuka](../spec.md) into the existing Browser and Practice screen on desktop and phone. Follow [ADR 0019](../../../docs/adr/0019-clean-runs-kept-on-the-exercise.md) for clean runs.

## RED

- [ ] Start with a saved kit exercise and a pending tempo change. Through the app’s public actions switch to Darbuka, open Malfuf, copy it and return to Drum kit. After reload, assert the kit tempo survived and each instrument reopens its own last exercise. Only the copy and original kit exercise are stored.

## Scope and acceptance

- [ ] Offer Drum kit and Darbuka at the top of the Browser and in phone navigation. Preserve existing kit first run and collections. Darbuka shows Library and Rhythms, opening Maqsum on first switch. On a phone, opening a rhythm returns to Practice.
- [ ] Stop playback on instrument change. On the desktop carry the editing mode across when the other exercise can be edited (proposed in the prototype, to confirm at triage). On a phone open practising. Settle edits, clear transient selections and keep separate last-open IDs on the device. Handle a missing last exercise gracefully. Switching instruments never converts an exercise.
- [ ] Keep one desktop shell mounted for both instruments. In matching modes (practising, editing, read-only) the header, title, ruler, sheet, row under it, editor and sidebars have the same rectangles before and after a switch, in both directions at 1440, 1280, 1024 and 900 px. An open Browser drawer stays open across a switch, and keyboard focus stays on the instrument control.
- [ ] Filter counts, rows, search and bulk selections by instrument. Share one folder namespace and keep empty folders visible. Never let a filtered selection affect hidden exercises. Full backup includes both instruments. Check mixed import and reloading a filed copy.
- [ ] Play all four read-only rhythms. Copy to Library opens a distinct, saved darbuka exercise with the original strokes and holds. Built-in tempo, lead and loop trials reset on reopen. Built-in clean runs stay on the device. A copy starts with none and saves its own runs and settings.
- [ ] Keep tempo presets, count-in, Click and Line controls, bar loops, lead, Call and response, and clean runs usable at both widths. Hide kit-only controls including Groove, feet, swing, sticking mode and kit notation choices. Restore the kit settings on return.
- [ ] Check keyboard and touch navigation, the collapsed Mix and Stand view. Changing screens still stops the other player. Expose darbuka editing only with 06. Never open kit editing tools on a darbuka copy.
- [ ] Simulate a failed save during an instrument switch. Stay on the edited exercise with its history, show retry and export, and clear undo, redo and clipboard only after a successful switch. Show the count of hidden members before folder removal and unfile the exercises from both instruments without deleting them.
- [ ] Show the three stroke audition buttons with their assigned hands in the Inspector and phone Settings. Switching lead flips those labels without moving any note or changing a sample.
