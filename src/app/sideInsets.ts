/**
 * Whether the browser has already kept the page clear of the screen's sides. Chrome on an iPhone held
 * sideways insets the page itself, clear of the camera, yet still reports the camera's inset, so
 * room left for it twice shows as a wide empty band. Its page is then narrower than the screen is across, as it is held.
 * Safari, and the app opened from the Home Screen, run the page to both edges.
 */
export function browserKeepsSidesClear(page: { width: number; height: number }, screenWidth: number, screenHeight: number): boolean {
  const across = page.width > page.height ? Math.max(screenWidth, screenHeight) : Math.min(screenWidth, screenHeight)
  return page.width < across - 1
}

/**
 * Keeps `data-browser-insets` on the root while `browserKeepsSidesClear`, which sets `--safe-left`
 * and `--safe-right` (styles/index.css) to nothing. Use them, not `env(safe-area-inset-left)` or `-right`.
 */
export function followSideInsets() {
  const update = () => {
    const root = document.documentElement
    root.toggleAttribute('data-browser-insets', browserKeepsSidesClear({ width: root.clientWidth, height: root.clientHeight }, screen.width, screen.height))
  }
  update()
  window.addEventListener('resize', update)
}
