# 22. The phone opens on Home

Date: 2026-12-16

Status: accepted

The drummer starts by choosing what to practice or carrying on from last time. Library and Rudiments shared the tab bar with Practice and the Metronome, even though both opened the same exercises page. Examples had no tab of its own.

## Decision

On a phone, that page is **Home**. Held upright, the tab bar has three screens, **Home**, **Practice** and **Metronome**. All the open instrument's collections are on Home. The tab bar takes the place of Done on Home, the back arrow on Practice and the menu button on the Metronome.

Home is a layer over the other two, not a screen beside them. It slides in from the left and leaves the tab bar clear, and it takes the place of the exercises panel a swipe right used to open. The exercise stops only once Home is all the way in, so a half swipe doesn't end a take.

The last exercise on this instrument is at the top of Home. A tap on it, or pulling the list down, takes Home down off Practice, which is always the screen under it then, even if Home came over the Metronome. (At first it had a Carry on button, which the owner found out of place.) On a first visit to the kit, Write bar 1 opens the editor instead, with Examples to hear first on Home. The invitation stays on the Practice sheet too.

A fresh phone tab opens on Home. A phone can reload the page after the drummer switches to another app, so a reload returns to the screen that tab last showed. We keep it in session storage. If that is blocked, the phone opens on Home.

This revises [ADR 0014](0014-metronome-is-its-own-screen.md) and [ADR 0020](0020-one-console-layout-replaces-the-looks.md) on the phone. The desktop still opens on the remembered Practice or Metronome screen. Home stays out of the device settings. Neither layout reopens the editor on reload.
