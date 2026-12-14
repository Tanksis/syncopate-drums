# 03: The browser

**What to build:** the left sidebar becomes the **browser**, replacing `LibrarySidebar`'s icon tabs.

- At the top, a place for the instrument switch (Drum kit | Darbuka), hidden until darbuka mode exists.
- **Collections:** Library, Rudiments, Examples, each with its count, as rows. The selected one is a lighter fill.
- Under them, the selected collection's tree: folders with ▸ / ▾, exercises indented, the open exercise in the selection fill. Folders, filter, rename, duplicate, drag to a folder, import and export work as they do now.
- An empty Library says so in one line, with New exercise and Import a file (ticket 11 uses this).

**Blocked by:** 01

**Status:** done

- [x] Browser with collections and tree; everything the Library sidebar does still works
- [x] Rudiment families fold as now
- [x] Empty Library state
- [x] CONTEXT.md: **Browser**

## Comments

- `LibrarySidebar` is renamed `Browser` (`src/features/library/Browser.tsx`); its desktop rail reads Browser. On the phone its full-screen panel keeps the title Exercises until the tab bar (ticket 12).
- The collections are a vertical tab list (Library, Rudiments, Examples with counts); the open exercise's collection keeps its blue dot while another shows. The device setting stays `libraryTab`.
- Folders and rudiment families fold with the app's drawn chevron icon rotated, rather than the ▸ / ▾ text glyphs (the craft floor asks for drawn icons).
- The empty Library's line drops the old "copy one from Examples" link, as the Examples collection is now a row just above it.
- The instrument switch's place is a comment at the browser's top; nothing renders until darbuka mode exists. Pattern strips are ticket 16.
