# 01. Keep an edit when saving fails

**Status:** ready-for-agent

**Blocked by:** none

A drummer whose device can't save an edit is told, and can try again or export it. Today the edit is lost at the next reload without a word: `flushSave` in [store.ts](../../../src/app/store.ts) forgets the exercise before its save has finished, and a failure only reaches the console. This helps the drum kit now, so it goes to `main` on its own. [06](06-browser-and-practice.md) needs it to switch instruments safely.

## RED

- [ ] Add `fake-indexeddb` as a dev dependency, for tests of the store against a real IndexedDB API. Give each test a new `IDBFactory` and call `vi.resetModules()`, so importing `store.ts` again is a reload. (Tried on 15 December 2026: a saved tempo survives that reload, and the license check passes.) Then make one `put` fail after a tempo change. Expect the store to name the unsaved exercise and a retry to save it. After a reload the new tempo is there.

## Scope and acceptance

- [ ] Keep an exercise as unsaved until its save succeeds. A later edit replaces the version waiting. A slow failure never puts an older version over a newer one.
- [ ] While a save has failed, show “Couldn’t save <name>” with Try again and Export, on desktop and phone. It goes once the exercise is saved. Showing it must not move the notation.
- [ ] Opening another exercise works as now. The failed one keeps its edits in the Library for the session, and the message stays until it is saved or deleted. Export includes the unsaved edits.
- [ ] Give callers one way to wait for pending saves and learn whether they succeeded.
- [ ] When storage couldn't be opened at all, keep today's behavior and message.
- [ ] Failed imports, folder changes and device settings are outside this ticket.
