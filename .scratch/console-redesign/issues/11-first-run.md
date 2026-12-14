# 11: First run teaches on the sheet

**What to build:** a first visit (an empty library and nothing opened before) opens an empty Untitled exercise instead of the first example with a welcome card: `exerciseToOpenAtLaunch` returns null in that case, so `launchApp` makes the Untitled one.

- The sheet shows four empty bars, faded, under "Write a line from your book", one line of help ("Click a square in the grid to add a hit. The notation writes itself as you go, with the sticking underneath."), and **Write bar 1**, which enters editing on bar 1.
- Under the sheet: "Or hear what it does first:" and the examples as links.
- The browser's empty Library (ticket 03).
- The welcome card and `welcomeDismissed` go. Untouched new exercises still aren't saved.

**Blocked by:** 03, 04, 08

**Status:** ready-for-agent

- [ ] First-run state and Write bar 1
- [ ] Example links
- [ ] WelcomeCard removed; the launch rule's tests updated
