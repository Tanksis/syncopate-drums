import { StrictMode } from 'react'
import { flushSync } from 'react-dom'
import { TitleBar } from '@/app/TitleBar'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import { desktopWindow, dropPageHabits, IN_DESKTOP_APP } from '@/app/desktop'
import { followScreen } from '@/app/screen'
import { followSideInsets } from '@/app/sideInsets'
import { launchApp } from '@/app/store'
import { followTheme } from '@/app/theme'
import { stopWhenAudioInterrupted } from '@/features/playback/transport'
import { keepAwakeWhilePlaying } from '@/features/playback/wakeLock'
import '@fontsource/geist/400.css'
import '@fontsource/geist/600.css'
import '@fontsource/geist/700.css'
import '@fontsource/geist-mono/400.css'
import '@fontsource/geist-mono/600.css'
import '@fontsource/geist-mono/700.css'
import '@/styles/index.css'

dropPageHabits()
followSideInsets()
keepAwakeWhilePlaying()
stopWhenAudioInterrupted()

const root = createRoot(document.getElementById('root')!)
if (IN_DESKTOP_APP) {
  // Show a working title bar even while the library is opening.
  flushSync(() => root.render(<TitleBar />))
  void desktopWindow().then((win) => win.show())
}

launchApp().then(() => {
  followScreen()
  followTheme()
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
