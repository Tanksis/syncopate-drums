# Logo: the pushed-off "!"

**Status:** approved on 15 December (design canvas, page "Logo directions", board **A1. The "!" alone**).

## Problem

The app has no logo. The favicon (`public/favicon.svg`) is a generic blue circle with a music note, and the header's `Wordmark` in `src/app/App.tsx` is plain bold text. Nothing says Syncopate! at a glance: not in a browser tab, not on a home screen, not in the header.

## Solution

The mark is an exclamation mark whose dot is pushed off the stem, landing just after it. That is the accent landing off the beat: syncopation. It is used three ways:

- **Mark:** the "!" alone. Used for the favicon, the app icon, and anywhere small.
- **Wordmark:** "Syncopate" set in type, followed by the mark in place of a typed "!". Used in the desktop header.
- **App icon:** the mark on the dark ground.

The stem is always ink. The dot is always the signal blue: the app's accent, `#58a6ff` on dark and `#1f6feb` on light.

## The mark

All sizes are drawn from one geometry, in a 46 × 100 box:

- **Stem:** 22 wide and 70 tall, corner radius 5, at the top left.
- **Dot:** radius 12, centred at (33, 88). That puts it half a stem-width past the stem's right edge, with a gap of 6 below the stem.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 46 100" role="img" aria-label="Syncopate!">
  <rect width="22" height="70" rx="5" fill="#e8e9eb"/>
  <circle cx="33" cy="88" r="12" fill="#58a6ff"/>
</svg>
```

On light, the stem is `#16181c` and the dot `#1f6feb`.

Rules:

- **Keep the offset.** Never centre the dot under the stem, and never move it closer or further: the offset is the idea.
- **Keep the colours.** Never recolour the dot to anything but the accent blue, and never put the stem in blue.
- **No effects.** No gradients, shadows, outlines or glows.
- **Clear space:** at least the dot's diameter on every side.
- **Smallest size:** 16 px tall, the favicon.

## The wordmark

The wordmark is "Syncopate" in the app's UI font (Geist):

- **Weight:** 650 if the variable font is loaded, otherwise 700.
- **Letter spacing:** −0.035em.
- **The "!":** after the word comes the mark as an inline SVG, not a typed "!". It is 0.78em tall with width auto (the 46:100 box), 0.05em to the left of it, and sits on the baseline with the dot dipping 0.06em below.

In the app, the stem is `currentColor` (the `ink` token) and the dot is `var(--color-accent)`, so it follows the dark and light modes with no extra code.

## Implementation

1. **Components:** add `src/components/Logo.tsx` with two of them.
   - `Mark({ className })`: the SVG above, `aria-hidden`, stem `fill="currentColor"`, dot `fill="var(--color-accent)"`.
   - `Wordmark()`: `<h1 aria-label="Syncopate!">` with a visible `<span>Syncopate</span>` and `<Mark>`, styled as above.
2. **Header:** replace `Wordmark` in `src/app/App.tsx` with the new one, and remove the old function. Keep the header's height and spacing as they are. The wordmark should take the same space the text did, at the header's current font size.
3. **Favicon:** replace `public/favicon.svg` with the provided file. It's the mark on a dark tile (`#17181b`, corner radius 7 of 32), so it reads on light and dark tabs alike.
4. **Home-screen icon:** add `public/apple-touch-icon.png`, 180 × 180, full bleed with no rounded corners (iOS rounds them). Add `<link rel="apple-touch-icon" href="/apple-touch-icon.png" />` to `index.html`, next to the favicon link.
5. **Brand sources:** add `public/brand/`, holding `mark.svg`, `mark-light.svg`, `app-icon.svg` (1024 square, the mark 62% of the height, centred on its bounds) and `app-icon-512.png`. They're for the README, the LinkedIn video and any future store listing.
6. **README:** put the mark at the top of `README.md`, using `public/brand/mark.svg` at 48 px tall.

If the provided PNGs are missing, render them from `public/brand/app-icon.svg` with any SVG rasteriser. Commit the PNGs, not the script.

## Testing

- The new favicon shows in a browser tab and reads clearly at 16 px.
- On an iPhone home screen ("Add to Home Screen"), the icon is the mark on the dark ground.
- The header in dark and light mode: the dot is the accent blue in each mode, and the stem is the ink colour.
- A screen reader announces the header as "Syncopate!" once, not "Syncopate exclamation" or the name twice.
- Nothing in the header shifts when the font loads.

## Out of scope

- **The animated version:** the dot dropping onto the "and" of four, board A3 on the canvas. A candidate for a launch or loading animation later.
- **The "S!" short form:** board A2.
- **A web app manifest:** if one is added later, use `app-icon-512.png`, plus a maskable version with the mark at 50% of the height.
- **Store listings and marketing pages.**
