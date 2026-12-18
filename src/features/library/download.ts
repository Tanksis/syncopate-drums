// Export as a browser download, or through the share sheet in the iPhone app, which can't download.

import { IN_IPHONE_APP, shareFile } from '@/app/native'
import type { Exercise, Folder } from '@/core'
import { exportFile, exportFileName } from '@/core'

/**
 * Downloads the exercises as an export file, with the folders they're in, named after the one
 * exercise or today's date.
 */
export function downloadExport(exercises: Exercise[], folders: readonly Folder[]) {
  const json = JSON.stringify(exportFile(exercises, folders), null, 2)
  const name = exportFileName(exercises, new Date())
  if (IN_IPHONE_APP) {
    shareFile(name, json).catch(() => {}) // closing the share sheet rejects too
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
