# 01: The desktop app on Windows

**What to build:** the app in its own window, from an installer, with no browser and no internet.

**Status:** done (#265)

**Depends on:** None. The owner moved it ahead of syncing on 18 December 2026.

- [x] Its own window, icon and name, opening where it was left
- [x] Opens offline, with everything inside it
- [x] No browser menu, reload, print or find, and labels can't be selected as on a page
- [x] Opening it again brings back the one window
- [x] Export asks where to save
- [x] The click stays steady with the window minimised for six minutes
- [x] The website is the same, and ships none of it

Not here: the app's own title bar, which is a separate piece of work; updates from inside the app, which need a place to publish versions; the Mac (ticket 02).

## Checked on the built app, 18 December 2026

- **Sound:** 2,291 sounds over six minutes minimised, none late. Each was ready at least 62 ms ahead, against 71 ms with the window in view.
- **Offline:** it asked nothing of the internet while opening and playing.
- **The installer** (10.4 MB) puts the app in for one user, with a Start menu entry, and takes it out again.
- **Export:** the Save window opened and the owner saved from it. The saved file itself wasn't read back.
- Windows 10, at 100% scaling. Not tried on Windows 11.
