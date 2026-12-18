// Export as a browser download, or in the desktop app to wherever the drummer saves it.

import { IN_DESKTOP_APP, saveFile } from '@/app/desktop'
import type { Exercise, Folder } from '@/core'
import { exportFile, exportFileName } from '@/core'

/**
 * Downloads the exercises as an export file, with the folders they're in, named after the one
 * exercise or today's date.
 */
export function downloadExport(exercises: Exercise[], folders: readonly Folder[]) {
  const json = JSON.stringify(exportFile(exercises, folders), null, 2)
  const name = exportFileName(exercises, new Date())
  if (IN_DESKTOP_APP) {
    saveFile(name, json).catch((error) => console.error('Export failed', error))
    return
  }
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // Some browsers start the download only after the click returns.
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
