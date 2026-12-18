// The desktop app (ADR 0025): the same web app, built with `vite build --mode desktop` and put in a window by Tauri.

import type { Theme } from '@/core'

/** Whether this build is the desktop app's. Fixed at build time, so the website ships none of Tauri. */
export const IN_DESKTOP_APP = import.meta.env.MODE === 'desktop'

/** Where the website is, for the pages the app opens in the browser. */
export const WEBSITE = 'https://tanksis.github.io/syncopate-drums/'

/** The keys that reload, print, search or look into a web page, with Ctrl (or a Mac's Cmd). */
const PAGE_KEYS = new Set(['r', 'p', 'f', 'g', 'j', 'u'])
const PAGE_FUNCTION_KEYS = new Set(['F3', 'F5', 'F7'])

/** Whether a key press is a browser's own, to do with the page rather than the app. */
export function isPageKey(press: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey'>): boolean {
  if (PAGE_FUNCTION_KEYS.has(press.key)) return true
  if (press.altKey) return press.key === 'ArrowLeft' || press.key === 'ArrowRight' // Back and forward.
  return (press.ctrlKey || press.metaKey) && PAGE_KEYS.has(press.key.toLowerCase())
}

/** Takes away what a browser gives every page: its keys, its right-click menu and selecting the labels. Call it once at launch. */
export function dropPageHabits(): void {
  if (!IN_DESKTOP_APP) return
  window.addEventListener('keydown', (e) => isPageKey(e) && e.preventDefault())
  window.addEventListener('contextmenu', (e) => {
    // A field to type in keeps its menu, for Copy and Paste.
    if (!(e.target instanceof Element && e.target.matches('input:not([type=range], [type=checkbox], [type=radio]), textarea'))) e.preventDefault()
  })
  document.documentElement.classList.add('select-none', '[&_input]:select-text')
}

export async function desktopWindow() {
  if (!IN_DESKTOP_APP) throw new Error('Window controls require the desktop app')
  const { getCurrentWindow } = await import('@tauri-apps/api/window')
  return getCurrentWindow()
}

/** Match the native controls and webview to the theme. Auto follows the system. */
export async function matchTitleBar(theme: Theme): Promise<void> {
  if (!IN_DESKTOP_APP) return
  await (await desktopWindow()).setTheme(theme === 'auto' ? null : theme)
}

/** Asks where to save a text file, in the system's own window. */
export async function saveFile(name: string, text: string): Promise<void> {
  if (!IN_DESKTOP_APP) return
  const { invoke } = await import('@tauri-apps/api/core')
  await invoke('save_file', { name, text })
}
