# 07. Write and revise a darbuka bar

**Status:** done (on `feature/darbuka-mode`, PR #223, 2026-12-15)

**Blocked by:** [06](06-browser-and-practice.md)

Allow entry on new and copied darbuka exercises with **A, stroke first**, which the owner chose on 15 December 2026. `Entries.tsx` in the prototype (`536a59a`) is the approved look. The rules are in the [spec](../spec.md#entry-rules). Keep [ADR 0020](../../../docs/adr/0020-one-console-layout-replaces-the-looks.md) selection behavior intact for drum kit.

## RED

- [x] Through public edit commands, hold D over positions 1–4, then put K at position 3. Expect D on 1–2 and K on 3–4. Undo restores the single four-position D. Redo restores both attacks. Verify the score and scheduled attacks agree, including after save and reload.

## Strokes and holds

- [x] Choose Dum, Tek, Ka or Hold, then tap a step. Choosing a stroke plays it, unless something is playing. An empty step takes a one-position stroke. Tapping the same stroke on its attack clears it and its hold. Another stroke replaces the attack and keeps its length. Inserting inside a hold splits it and inherits the remaining length.
- [x] With Hold chosen, tapping the empty step right after a stroke or its hold extends it. Tapping a held step ends the hold just before it. Tapping an attack, or a step with nothing before it to hold, changes nothing.
- [x] Dragging from a stroke sets its hold too. Both ways cross beats, including the phone row break, and stop at the next attack or barline. A drag must not also clear the note. One completed drag is one undo step.
- [x] D, T, K and `-` choose the stroke or Hold. ← and → move between steps and ↑ and ↓ between bars. Enter does what a tap does. Delete and Backspace clear a stroke with its hold. Keep the kit's keys for bars, loop, undo/redo, playback and Esc, and list the darbuka's in the key sheet. Space stays play/pause unless a control has focus. Check focus in name fields and dialogs.

## Exercises and bars

- [x] Offer New in the Darbuka Library with a 4/4 or 2/4 choice, filed beside the open exercise as on the kit. It has one silent bar and that meter stays fixed. New and Copy to Library open in editing, as in the prototype.
- [x] Support several bars. Check adding, duplicating, copying, pasting and deleting, valid loop bounds and undo back to the original. Deleting the last bar leaves one empty bar, as on the kit. A bar pastes only into the same meter.
- [x] Use four steps per beat, every beat in one row on the desktop and two beats per row on phones. Keep the notation visible while editing. Show which stroke is active, plus the beat and position in accessible step names. Refresh the strip, notation and playback from the same saved exercise.

## Switching and checks

- [x] On the desktop carry editing across an instrument switch when the other exercise can be edited (the owner, 15 December). On a phone open practising. Extend 06's rectangle check to editing: the bar editor has the kit's height, including the taller one while the open kit exercise is empty and shows its hint.
- [x] Keep kit shortcuts and bar data isolated, clearing clipboard and history after each successful instrument change.
- [x] Try the whole edit on desktop and phone. Editing has no response turn. Read-only rhythms reject mutations even through shortcuts. Keep kit marks, row controls, triplets and cross-bar holds out of this editor.

## Comments

For 08, the ADR's decisions:
- The editor state is a union by instrument. Each has its own pure reducer (`applyEdit`, `applyDarbukaEdit`) and one `dispatch` sends a command to the open one.
- Entry is stroke first, with Hold as a fourth choice.
- The selection is a step, which can be a rest, unlike the kit's selected note.
- The meter is fixed when the exercise is made.
- The darbuka's editor takes the kit editor's height. `BAR_EDITOR_HEIGHT` in `GridEditor.tsx` copies it, so it has to change if the kit's does.

The key list is `DARBUKA_KEY_HELP` in `keyHelp.ts`. The key sheet shows it. The Help page still has only the kit's keys.

Where the ticket was silent:
- Tapping a step is silent. Choosing a stroke plays it. Dum is chosen when an exercise opens.
- Delete on a held step clears the stroke sounding there.
- Duplicating your own darbuka exercise stays practising, as on the kit.
- Undo restores the loop only if the number of bars changed, as on the kit.
- On the desktop the editor takes the focus as it opens, so its keys work at once.

Known: at about 1025 to 1030 px wide the kit's own toolbar wraps on some bars, so a switch while editing can move the notation by about 34 px. The kit was left alone.

Not tested: a real phone, Safari or a screen reader.
