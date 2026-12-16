# 15: A better-looking Done on the phone

**What to build:** Restyle Done on the phone. The owner, on 16 December 2026: "I really don't like how the 'Done' button looks."

**Status:** done, by [phone look ticket 02](../../phone-look/issues/02-no-done.md) (2026-12-16)

**Depends on:** None

**Update, the same day:** shown three looks, the owner chose none: "i dont want it to say done." The word goes, and [phone look ticket 02](../../phone-look/issues/02-no-done.md) does it.

They haven't said which Done or what is wrong with it. The phone has several looks, so settle them together:

- Editor header (`PhoneHeader.tsx`): a wide grey box with a border, beside the name
- `DoneButton`, in both settings screens, the sheets and the exercises panel: a 44 px square the word only just fits
- `DoneButton quiet`, in the sideways editor: blue text with no box
- Filter (`LibraryCards.tsx`) and the Library's own (`Browser.tsx`): ordinary buttons

- [ ] Show the owner two or three looks on the real screens, light and dark, and let them choose
- [ ] Use the chosen look wherever the phone shows Done
- [ ] Keep the target at least 44 px, the screen reader names and the desktop as they are
