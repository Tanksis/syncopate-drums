# 13. Looks are skins over one layout

Date: 2026-10-14

Status: superseded by [ADR 0020](0020-one-console-layout-replaces-the-looks.md) (2026-12-14): Console changes the layout, so it can't be a skin. It is the app's one look, and Warm, Studio and the `look` setting go. The mode (Auto, Light, Dark) stays.

The user wants the app's visual style to be a choice. Six of the mocked-up directions became **looks**: Studio, Warm, Bold, Score, Riso and Catalogue (`.scratch/design-and-looks/spec.md`). *Amended 2026-10-15:* only Warm (the default) and Studio remain; see the end. The app already draws every colour from tokens in `src/styles/index.css` and switches light and dark with `data-theme` on `<html>`. Looks reuse that mechanism.

## What a look may change

A look is a set of design-token values plus a fixed set of ornaments:

- **May change:** colours (including the few that most looks derive from the accent or the dividers: the Play button's fill and edge, a ghost control's hover and the notation's accent), fonts (body, display, numbers), corner radius (small, large, and a chip's: a segmented control and its options, which Warm makes round pills), border width, and shadows.
- **Ornaments:** fixed hooks, set by tokens:
  - a box-shadow under the header (Catalogue's stripes), and its height, which the header keeps as room below it;
  - an offset shadow on cards (Bold, Riso);
  - the wordmark's font, style, case, shadow and colour, and the colour of its "!";
  - the section headings' case and caps (Score's small caps).
- **Never changes:** layout, sizes or spacing. Every look lays out exactly like Studio, so behaviour, hit targets and the notation's fit are the same whichever is chosen, and are tested once. A heavier border is the one exception: Bold's and Riso's 2 px borders make a bordered control 2 px taller, so things below it sit a few px lower. So does Catalogue's 18 px of stripes, which the header keeps room for rather than drawing over what's below.
- **The notation:** a look's colours and its sticking-and-bar-number font apply. Noteheads, rests and beams keep the standard engraving font.

A look is never free-form CSS. A new ornament means adding a token-driven hook that every look can set.

## Look and mode are two settings

The device setting `theme` (Auto / Light / Dark) stays as the **mode**. `look` is a second device setting, defaulting to Studio. *Amended 2026-10-14:* the app calls a look a **theme**, and the default is Warm; the code keeps `look`, and its `theme` setting stays the mode.

- Studio, Warm and Bold come in light and dark, and follow the mode.
- Score, Riso and Catalogue are **light only**: their identity is paper and ink. Choosing one sets the mode to Auto, and the look draws light whatever the mode or the device says. Mode is disabled while it's chosen. Leaving it keeps the mode at Auto.

The pure core decides this (`withLook`, `drawnMode`). `<html>` carries `data-look` and `data-theme`, and the inline script in `index.html` applies both before the first paint from mirrored keys, as it does now for the theme.

## Fonts are self-hosted, per look

The looks' fonts come from `@fontsource` packages and load by a dynamic import of the active look's fonts only. Nothing is fetched from Google, the app works offline, and a drummer on Studio never downloads Shrikhand.

The fonts are OFL-1.1, which the shipped-licence check didn't allow. `scripts/check-licenses.mjs` now allows `OFL-1.1` for `@fontsource/*` packages only. Code dependencies stay MIT, ISC or CC0.

## Consequences

- Adding a look means one block of token values (two with dark), its fonts and a menu entry. No component changes.
- Components must use tokens for radius, border width, shadows and fonts as well as colour, or a look won't reach them.
- Every look is checked to AA in each of its modes.

## Amendment 2026-10-15: two looks

The user cut the looks to **Warm** (the default) and **Studio**. Bold, Score, Riso and Catalogue, their tokens and their fonts are gone. A stored look the app no longer has loads as Warm, as any unknown look did. With no light-only look left, `withLook`, `LIGHT_ONLY_LOOKS` and the disabled Mode went too; `drawnMode` takes only the mode. The ornament hooks stay, so a look can still be added as one token block and its fonts.
