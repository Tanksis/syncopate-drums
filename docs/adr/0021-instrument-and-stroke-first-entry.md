# 21. Each exercise carries its instrument and darbuka entry starts with the stroke

Date: 2026-12-15

Status: accepted

A drummer can save a kit line and a darbuka rhythm in the same folder. Opening either must restore the right editor, notation and sounds. The letter K alone is ambiguous. On the kit it means kick, while on the darbuka it means Ka, played on the rim with the hand opposite the lead.

## Store the instrument on the exercise

In [the model](../../src/core/model.ts), `instrument` distinguishes `drum-kit` and `darbuka`. Both share identity, filing, lead hand, practice history and the practice settings they have in common. The kit keeps its two rows, sticking and groove. A darbuka bar holds an ordered list of attacks, each with a stroke, a zero-based position and a positive length in sixteenths. Attacks cannot overlap or run past the barline. A silent bar has an empty list.

The editor, sheet, Library strip and shared player read those same attacks. Gaps give rests. A hold can cross a beat and produce a tie, but only the attack plays a sound and gets a letter. Mirroring the lead changes which hand plays each stroke. Every bar of a darbuka exercise uses the same meter, 4/4 or 2/4.

The Browser remembers the last exercise on each instrument. Switching saves pending edits and opens the other exercise. Converting a kit exercise to darbuka would lose information such as simultaneous hand and foot notes, so switching leaves both exercises intact.

## Choose the stroke, then the step

The owner chose A in the [editor comparison](../../.scratch/darbuka/prototype.md). A single row of steps per beat leaves room for the count and explicit holds on a phone. Repeated strokes take one tap each. Alternating strokes requires changing the choice, but a drummer can jump straight to any gap to fill it.

Choose Dum, Tek or Ka, then tap a step. Repeating the same stroke there removes the note and its hold. A different stroke replaces it at the same length. A stroke placed within a hold takes the rest of that hold. Choose Hold to extend a note one step or to shorten it before a held step. Dragging from the note also sets its duration. The choice is temporary.

This keeps [grid entry](0009-grid-only-entry.md) on both instruments. [Editing by selection](0020-one-console-layout-replaces-the-looks.md) remains the kit interaction. Darbuka shortcuts apply only in its editor.

## Compatibility

Schema 13 adds the instrument to stored exercises and backups. The [migration](../../src/core/migrate.ts) tags every v12 exercise as `drum-kit` and preserves its contents. IndexedDB stays at version 3. An older open tab can still write a v12 kit record, so migration runs at launch even when the database version is unchanged.

Full backups include both instruments. A conflicting ID can replace an exercise only on the same supported instrument. For recovery, keep schema 13 and turn off [DARBUKA_ENABLED](../../src/app/darbuka.ts). Returning to a v12 reader would hide every migrated exercise, including the kit library.
