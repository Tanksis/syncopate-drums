import { useEffect, useState, type ReactNode } from 'react'
import { keepFocus } from '@/components/keepFocus'
import { Wordmark } from '@/components/Logo'
import { desktopWindow, IN_DESKTOP_APP } from './desktop'

// macOS supplies the three traffic lights over the webview. Windows draws its own buttons here.
const mac = IN_DESKTOP_APP && /Macintosh/.test(navigator.userAgent)

function WindowButton({ name, action, children }: {
  name: string
  action: 'minimize' | 'toggleMaximize' | 'close'
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={name}
      title={name}
      onMouseDown={keepFocus}
      onClick={async () => (await desktopWindow())[action]()}
      className={`grid h-full w-[46px] place-items-center focus-visible:-outline-offset-2 ${action === 'close' ? 'hover:bg-[#c42b1c] hover:text-white' : 'hover:bg-hover'}`}
    >
      <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor">
        {children}
      </svg>
    </button>
  )
}

function WindowButtons() {
  const [maximized, setMaximized] = useState(false)
  useEffect(() => {
    // Snapping, keyboard shortcuts and dragging can all change the state outside React.
    let latest = 0
    async function sync() {
      const request = ++latest
      const value = await (await desktopWindow()).isMaximized()
      if (request === latest) setMaximized(value)
    }
    void sync()
    window.addEventListener('resize', sync)
    return () => {
      latest++
      window.removeEventListener('resize', sync)
    }
  }, [])
  return (
    <div className="relative ml-auto flex h-full shrink-0 items-center before:absolute before:h-6 before:border-l before:border-line">
      <WindowButton name="Minimize" action="minimize"><path d="M1 6.5h10" /></WindowButton>
      <WindowButton name={maximized ? 'Restore' : 'Maximize'} action="toggleMaximize">
        <path d={maximized ? 'M1.5 3.5h7v7h-7z M3.5 3.5v-2h7v7h-2' : 'M1.5 1.5h9v9h-9z'} />
      </WindowButton>
      <WindowButton name="Close window" action="close"><path d="M1 1l10 10M1 11L11 1" /></WindowButton>
    </div>
  )
}

/** The same draggable row during startup, in the workstation and above a modal's inert backdrop. */
export function TitleBar({ children, modal = false }: { children?: ReactNode; modal?: boolean }) {
  const [active, setActive] = useState(document.hasFocus())
  useEffect(() => {
    const sync = () => setActive(document.hasFocus())
    sync()
    window.addEventListener('focus', sync)
    window.addEventListener('blur', sync)
    return () => {
      window.removeEventListener('focus', sync)
      window.removeEventListener('blur', sync)
    }
  }, [])
  return (
    <header
      data-tauri-drag-region="deep"
      className={`flex h-11 shrink-0 items-center gap-1.5 bg-panel text-ink min-[1100px]:gap-3 ${mac ? 'pr-4 pl-20' : 'pl-2 min-[1100px]:pl-4'} ${modal ? 'fixed inset-x-0 top-0 z-50' : ''} ${active ? '' : '*:opacity-60'}`}
    >
      {children ?? <Wordmark />}
      {!mac && <WindowButtons />}
    </header>
  )
}
