# 01. Keep an edit when saving fails

**Status:** done (merged in PR #222, 2026-12-15)

**Blocked by:** none

A drummer whose device can't save an edit is told, and can try again or export it. Today the edit is lost at the next reload without a word: `flushSave` in [store.ts](../../../src/app/store.ts) forgets the exercise before its save has finished, and a failure only reaches the console. This helps the drum kit now, so it goes to `main` on its own. [06](06-browser-and-practice.md) needs it to switch instruments safely.

## RED

- [x] Add `fake-indexeddb` as a dev dependency, for tests of the store against a real IndexedDB API. Give each test a new `IDBFactory` and call `vi.resetModules()`, so importing `store.ts` again is a reload. (Tried on 15 December 2026: a saved tempo survives that reload, and the license check passes.) Then make one `put` fail after a tempo change. Expect the store to name the unsaved exercise and a retry to save it. After a reload the new tempo is there.

## Scope and acceptance

- [x] Keep an exercise as unsaved until its save succeeds. A later edit replaces the version waiting. A slow failure never puts an older version over a newer one.
- [x] While a save has failed, show “Couldn’t save <name>” with Try again and Export, on desktop and phone. It goes once the exercise is saved. Showing it must not move the notation.
- [x] Opening another exercise works as now. The failed one keeps its edits in the Library for the session, and the message stays until it is saved or deleted. Export includes the unsaved edits.
- [x] Give callers one way to wait for pending saves and learn whether they succeeded.
- [x] When storage couldn't be opened at all, keep today's behavior and message.
- [x] Failed imports, folder changes and device settings are outside this ticket.

## Comments

For 06: `saveNow()` on the store sends every pending save and resolves true when all are stored. False means `failedSaves` holds at least one ID, which may not be the open exercise's.

The ticket didn't say where the message goes. It's at the right of the exercise's name on the desktop, over the foot of the notation on an upright phone, and beside the name on a sideways one. Several failures share one message. Stand view doesn't show it until Stop. Failing to store only the time an exercise was opened isn't reported, as that isn't an edit.

Closing the tab while a save is failing still loses the edit. Real phones, Safari and a disk that is really full weren't tested.
