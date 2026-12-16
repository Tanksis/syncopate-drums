# Darbuka upgrade and recovery

The first v13 launch tags each existing exercise as drum kit. IndexedDB stays at version 3. **Never deploy v12 to recover.** It hides every v13 exercise, including the kit Library.

## If Darbuka has to be switched off

1. Start from the affected v13 release on a fix branch. In [darbuka.ts](../src/app/darbuka.ts), set `DARBUKA_ENABLED` to `false`. Keep the v13 migration, import and export code.
2. Run `npm ci` and `npm run build`. Test this build against a disposable, already upgraded Library using the rehearsal below. Keep the normal build separate.
3. Confirm the kit exercise opens even when a Darbuka copy was open last. The instrument switch should be gone. In **Library → More library actions → Export all**, check the JSON has version 13 and both exercises, including their practice settings, clean runs and filing.
4. Use the usual PR and release checks before deploying. Keep the same site origin. After the fix, re-enable the switch on v13 and repeat the rehearsal. There is no down migration or need to clear site data.

Before upgrading a real device, export the Library, resolve any failed saves and close old tabs. A v12 tab left open can write a kit exercise back in its earlier format. The next v13 launch upgrades it again. Edits to the same exercise in two tabs can still overwrite one another. Reload the current app before taking a fresh backup.

## Rehearse without personal data

Use three separate build directories. Run `npm ci` and `npm run build` in separate checkouts of the last deployed v12 revision (tested with `0238808`), the v13 candidate and the same v13 candidate with the switch off. Pass each directory containing `index.html` to the script in that order.

Run these commands from the candidate checkout. The optional browser tools go in an ignored directory, outside the app dependencies. Skip installation if Node already resolves `playwright-core` with its Chromium browser.

```powershell
npm install --prefix .vite/rehearsal playwright-core
node .vite/rehearsal/node_modules/playwright-core/cli.js install chromium
$env:NODE_PATH = (Resolve-Path .vite/rehearsal/node_modules).Path
node scripts/darbuka-upgrade.cjs ../v12/dist dist ../recovery/dist
```

The script serves the builds directly to disposable Chromium profiles at the same intercepted localhost address. No server or personal browser profile is needed. A failed assertion exits nonzero.

It opens a synthetic v12 kit exercise at 117 BPM with a groove, accent, folder and clean run. It edits Maqsum, checks the held Ka and the following Tek, reloads and restores a full export into a second profile. It compares the exercises including history and folder by name, allowing local folder IDs and last-opened times to change.

It also injects a quota error on the second migration write, compares all stores with their pre-upgrade contents, then retries. Other checks cover a failed edit and retry, a cross-instrument ID conflict, a missing last-open exercise, a live v12 tab and the v13 recovery build. The Play/Stop check covers the transport. Listen separately on a real device.

The same run measures the desktop header while navigating between Practice and Metronome with the keyboard. It compares the sheet bounds while switching instruments in both directions with the editors open, including each width from 1025 to 1030 px.
