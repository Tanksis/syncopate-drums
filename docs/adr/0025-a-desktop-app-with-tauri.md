# 25. The desktop app is the web app in its own window, with Tauri

Date: 2026-12-18

Status: accepted

The owner asked for the app on Windows and Mac "without the webapp, similair to discord", and not with Electron.

- **Electron** was ruled out by the owner. It also ships a whole Chromium with each app.
- **Fully native apps** would mean two more sets of screens to keep, for a layout that already suits a desktop.
- **Tauri 2** puts the app we have in a window, drawn by the system's own web engine: WebView2 on Windows, WebKit on the Mac. The installer is about 10 MB, most of it the drum samples.

The third was chosen.

## Consequences

- `src-tauri/` holds the native part. It does three things: keeps one window, remembers where it was, and asks where to save an export. Beyond its own window, the page can ask only to save that file and to open the app's two websites, the feedback form and its own (`capabilities/main.json`).
- `vite build --mode desktop` builds the app for it. What differs is in `src/app/desktop.ts`, behind a constant fixed at build time, so the website ships none of Tauri.
- The app's files are inside it, so it opens offline. It changes only when a new version is installed.
- It keeps its own library, apart from the browser's. Export and Import move exercises between them until syncing is built. The library is stored under the app's identifier and address (`io.github.tanksis.syncopate`, `tauri.localhost`), so changing either would leave it behind.
- Two web engines now matter on the desktop, not only Chrome's.
- A shipped package may offer a choice of licences, if one of them is MIT, ISC or CC0, as Tauri's does.
