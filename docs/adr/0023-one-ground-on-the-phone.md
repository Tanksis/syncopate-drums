# 23. One ground on the phone, and no sheet

Date: 2026-12-16

Status: accepted

On an iPhone the header was a lighter bar with a line under it, the notation a white sheet, and Safari's bars sat around both. The owner found that it looked like a web app next to the apps they use.

## Decision

On a phone one colour, the ground, runs behind everything from the status bar to the foot: `--bg`, near black in dark and white in light. The header, the tabs and the transport sit on it with no bar of their own.

The notation sits on it too. [ADR 0020](0020-one-console-layout-replaces-the-looks.md) made the sheet white in both modes; that now holds only on the desktop, where the owner wants to keep it. In dark, bright notes on a dark page glare, so the notation has its own ink (`--note`), softer than the text, and its staff (`--staff`) is softer again. `npm run check-contrast` covers both.

The site has a web app manifest, so a phone can add it to its Home Screen and open it full screen. There is still no service worker, so it needs a connection. `theme-color` follows the mode and gives the browser's bars the ground's colour. An app opened from an iPhone's Home Screen may not use it for the status bar, above all when the app's mode isn't the phone's own; that hasn't been tried on a device yet. We did not choose iOS's see-through status bar (`black-translucent`), as its text is always white and would be lost on the light ground.

## Consequences

- Anything drawn on the notation must read in the dark colours as well as the light.
- On iOS an app on the Home Screen doesn't share Safari's storage. Exercises saved in Safari have to be exported and imported once.
- Web audio on a locked iPhone isn't reliable. An App Store app could play it natively; that is [a later ticket](../../.scratch/phone-look/issues/09-app-store.md).
