// The iPhone app (ADR 0024): the same web app, built with `vite build --mode ios` and wrapped by Capacitor.

/** Whether this build is the iPhone app's. Fixed at build time: each function checks it first, so the website ships none of Capacitor. */
export const IN_IPHONE_APP = import.meta.env.MODE === 'ios'

/** Where the website is, for the pages the app opens in the browser. */
export const WEBSITE = 'https://tanksis.github.io/syncopate-drums/'

/** Draws the iPhone's clock and battery to read on the mode's ground. */
export async function matchStatusBar(mode: 'light' | 'dark'): Promise<void> {
  if (!IN_IPHONE_APP) return
  const { SystemBars, SystemBarsStyle } = await import('@capacitor/core')
  await SystemBars.setStyle({ style: mode === 'dark' ? SystemBarsStyle.Dark : SystemBarsStyle.Light })
}

/** Opens the share sheet on a text file, to save it to Files or send it. */
export async function shareFile(name: string, text: string): Promise<void> {
  if (!IN_IPHONE_APP) return
  const [{ Directory, Encoding, Filesystem }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')])
  const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 })
  await Share.share({ files: [uri] })
}
