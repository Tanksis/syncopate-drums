# 03: The notation, drawn by Swift

**What to build:** VexFlow lays the exercise out in the script and Swift draws the result.

**Status:** ready-for-agent

**Depends on:** 02

- [ ] `staff.ts` no longer touches the page itself: what it needs from it goes behind a drawing layer. The website’s notation doesn’t change, compared pixel by pixel.
- [ ] In the app that layer records lines, rectangles, curves and glyphs, and Swift draws them in Bravura, sharp at every size
- [ ] VexFlow measures text with the fonts’ real widths, read from Core Text
- [ ] A note can be found from a touch, and the playhead can follow a note
- [ ] Side by side with the website: every built-in example and rudiment, one darbuka rhythm, light and dark
- [ ] The time from edit to redraw on the iPhone, with 2, 4 and 16 bars

A first try on 18 December 2026 laid out one percussion bar this way, with made-up widths. `staff.ts` uses the page’s SVG in about 30 places.
