# 02: On the desktop, editing stays on when another exercise is opened

**What to build:** With the editor open on the desktop, opening another exercise keeps it open, on the new exercise. Today `switchTo` turns editing off unless it's asked not to; only the instrument switch asks (`keepEditing`).

**Status:** done (merged in PR #226, 2026-12-16)

- [x] With editing on, opening one of the drummer's own exercises from Collections keeps the editor open, on bar 1, with nothing selected
- [x] The same after Duplicate, after deleting the open exercise, and after a switch of instrument, as now
- [x] A built-in exercise can't be edited, so it opens without the editor, with Copy to edit. The next one of the drummer's own opens with the editor again, and so does the copy
- [x] Done editing and Esc turn it off for whatever is opened next. The app still starts practicing
- [x] New opens the new exercise in the editor when editing is on (the owner)
- [x] Opening an exercise from the Metronome screen still practices it
- [x] The phone still opens every exercise practicing, as Home is for picking one to play
- [x] Tests in the store for each of these, and a check in the browser with real clicks
