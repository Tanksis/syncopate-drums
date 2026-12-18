import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import { dropPageHabits } from '@/app/desktop'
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

launchApp().then(() => {
  followScreen()
  followTheme()
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
