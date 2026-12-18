# 02: The music logic inside the app

**What to build:** `src/core` as one script in JavaScriptCore, called from Swift.

**Status:** ready-for-agent

**Depends on:** 01

- [ ] An entry in `src/native/` that takes and returns JSON: list the built-ins, apply an edit, say what to draw, schedule the next stretch of sound
- [ ] Built into the app by Xcode, never committed
- [ ] The same examples give the same answers in Vitest and in the app’s tests
- [ ] A script error shows up as a Swift error, never silently
- [ ] Timed on the iPhone with 2, 4 and 16 bars: one edit, what to draw, and scheduling 100 ms. The numbers go in this ticket.

The core itself was tried without a browser on 18 December 2026 and needed nothing extra. VexFlow needs a stand-in for `structuredClone` (ticket 03).
