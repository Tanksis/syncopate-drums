# 04: The sound

**What to build:** The click and the drums, played by `AVAudioEngine` from the events the core schedules.

**Status:** ready-for-agent

**Depends on:** 02

- [ ] The samples and levels the website uses (`src/features/playback/engine.ts`)
- [ ] Each sound starts on its exact time, whatever else the app is doing
- [ ] Changing the tempo while it plays keeps its place, as on the website
- [ ] Sound with the silent switch on, and with the phone locked
- [ ] A call, an alarm or unplugged headphones stop it cleanly, and Play starts it again
- [ ] Five minutes recorded at 200 BPM: no click further than 1 ms from its place, and no drift
