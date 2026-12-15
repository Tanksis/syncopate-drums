# 05: The inspector's practice settings

**What to build:** the right sidebar becomes the **inspector**, replacing `SettingsSidebar`. Practising, it holds the practice settings as label-and-value rows in sections:

- **Time:** Meter, Swing.
- **Groove:** Pattern, Bass drum, Hi-hat foot.
- **Sticking:** Mode, Lead.
- **Playback:** Tempo (− value +, Tap), Count-in, Loop, Click.

Clicking a value opens its control in place (a segmented control or a menu), and the row shows the new value. Sections fold, and the folded ones are remembered on the device. Pattern's "picking Ride sets Triplet swing" notice with Undo stays.

**Blocked by:** 01

**Status:** ready-for-human

- [x] Inspector with the four sections; every practice setting reachable
- [x] Folded sections remembered
- [x] CONTEXT.md: **Inspector**

Implementation note: the existing device settings model stores the folded section names. The Pattern notice/Undo, rudiment hiding, reset-overrides action, and Loop picker are preserved. Ticket 01's Console tokens are not on this `main` yet; the Inspector uses the current shared tokens and does not change the app shell in `App.tsx`.
