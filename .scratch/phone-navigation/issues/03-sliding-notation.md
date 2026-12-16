# 03: The line follows the swipe

**What to build:** Draw every bar on one sliding line while editing upright. Use the centre view in the [prototype](../mockups/editing-prototype.png).

**Status:** done (merged in PR #229, 2026-12-16)

**Depends on:** None

- [x] Centre the current bar with its neighbours showing. Keep Written or Played and never cover the bar strip
- [x] Swipe on empty squares to change bars. Follow the finger and settle on one bar. Dragging a note still sets its hold
- [x] Tap notation, a bar number or + to move there without selecting intervening bars. Edits and Play leave the line still
- [x] Check long lines with touch at 360 px wide and 390 × 664, and 390 × 780. Keep sticking letters and both tuplet brackets visible on short screens
- [x] Update Editing in CONTEXT.md and Help
