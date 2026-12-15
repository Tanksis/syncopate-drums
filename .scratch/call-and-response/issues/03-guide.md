# 03. The guide, starting with Call and response

**Status:** done (PR #214, 2026-12-15)

**Blocked by:** [02](02-turn-controls.md)

A drummer who has never met Call and response can find out what it is for and how to practise with it, without leaving the app. The user asked for this on 15 December 2026, with Darbuka Companion's guide as the model. Its App Store listing describes a “Learn the Basics” introduction and context beside each rhythm. Its in-app pages have not been seen, so the layout here is a proposal.

- [x] Add a Guide section to Help, after Quick start, that later features can add entries to. Each entry answers the same four things in plain words: what it is, what it is for, how to use it, and one exercise to try.
- [x] Write the Call and response entry from the [spec](../spec.md). Explain that the answer is as long as the loop, so looping one or two bars is the place to start. Say how to turn it on, on the desktop and on a phone. Use the [kit example](../spec.md#try-it-at-the-kit) as the exercise to try.
- [x] Put a small “How it works” button by the Call and response control on desktop and phone. It opens Help at that entry. Closing returns focus to the button and leaves playback alone.
- [x] Nothing opens by itself. There is no tour or pop-up, in keeping with [First run](../../../CONTEXT.md).
- [x] Use the words of CONTEXT.md and the labels on screen. Keep each entry short enough to read on a phone without much scrolling.
- [x] Check keyboard, simulated touch and the accessibility tree, in light and dark at 390 × 844 and 1280 × 800.

## Comments

Checked in simulated Chromium at both sizes and in both themes with jazz comping playing. Tab from the setting, Enter and touch opened Help on the focused Call and response heading. Escape and the close button returned focus to the trigger while playback continued. The entire entry fit on the phone without scrolling. Opening Help from the desktop header still started at Quick start.

15 December 2026, later: the user asked for the “How it works” links (here, on Gap and on Ramp) and the Call and response switch in the desktop header to go. The controls are clear without them. The Guide stays in Help, and Call and response stays in the Inspector and the phone's settings.
