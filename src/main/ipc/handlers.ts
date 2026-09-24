import { statSync } from 'fs'
import { ipcMain, dialog, shell, BrowserWindow } from 'electron'
import Store from 'electron-store'
import { CHANNELS } from './channels'
import { runConversion, cancelConversion } from '../converters'
import { getLibreOfficePath } from '../utils/libreoffice-path'
import { ACCEPTED_EXTENSIONS } from '../../shared/formats'
import type { ConversionJob, FileInfo } from '../../shared/types'

const store = new Store<{ outputFolder?: string }>()

type GetWindow = () => BrowserWindow | null

export function registerHandlers(getWindow: GetWindow): void {
  const withWindow = <T>(fn: (win: BrowserWindow) => T, fallback: T): T => {
    const win = getWindow()
    return win && !win.isDestroyed() ? fn(win) : fallback
  }

  ipcMain.handle(CHANNELS.CONVERT_FILE, async (_e, job: ConversionJob, outputDir: string) => {
    try {
      return await runConversion(job, outputDir, (jobId, progress) => {
        const win = getWindow()
        if (win && !win.isDestroyed()) {
          win.webContents.send(CHANNELS.CONVERSION_PROGRESS, { jobId, progress })
        }
      })
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : String(err) }
    }
  })

  ipcMain.on(CHANNELS.CANCEL_CONVERSION, (_e, jobId: string) => {
    cancelConversion(jobId)
  })

  ipcMain.handle(CHANNELS.SELECT_OUTPUT_FOLDER, async () => {
    const win = getWindow()
    if (!win || win.isDestroyed()) return null
    const result = await dialog.showOpenDialog(win, {
      properties: ['openDirectory'],
      title: 'Выберите папку для сохранения',
    })
    if (!result.canceled && result.filePaths[0]) {
      store.set('outputFolder', result.filePaths[0])
      return result.filePaths[0]
    }
    return null
  })

  ipcMain.handle(CHANNELS.SELECT_FILES, async () => {
    const win = getWindow()
    if (!win || win.isDestroyed()) return []
    const result = await dialog.showOpenDialog(win, {
      properties: ['openFile', 'multiSelections'],
      title: 'Выберите файлы для конвертации',
      filters: [
        // Derived from the shared registry, so the dialog can never drift
        // away from what the app actually supports.
        { name: 'Поддерживаемые файлы', extensions: [...ACCEPTED_EXTENSIONS] },
        { name: 'Все файлы', extensions: ['*'] },
      ],
    })
    return result.canceled ? [] : result.filePaths
  })

  ipcMain.handle(CHANNELS.GET_FILE_INFO, (_e, paths: string[]): FileInfo[] =>
    paths.map(path => {
      try {
        return { path, size: statSync(path).size }
      } catch {
        return { path, size: 0 }
      }
    }),
  )

  ipcMain.handle(CHANNELS.GET_OUTPUT_FOLDER, () => store.get('outputFolder') ?? null)

  ipcMain.handle(CHANNELS.GET_LIBREOFFICE_STATUS, () => {
    const path = getLibreOfficePath()
    return { available: path !== null, path: path ?? undefined }
  })

  ipcMain.handle(CHANNELS.OPEN_OUTPUT_FOLDER, () => {
    // Opens only the folder the app itself stored — never an arbitrary path
    // handed over from the renderer.
    const folder = store.get('outputFolder')
    return folder ? shell.openPath(folder) : 'Папка не выбрана'
  })

  ipcMain.on(CHANNELS.WINDOW_CONTROL, (_e, action: 'minimize' | 'maximize' | 'close') => {
    withWindow(win => {
      if (action === 'minimize') win.minimize()
      else if (action === 'maximize') {
        if (win.isMaximized()) win.unmaximize()
        else win.maximize()
      } else win.close()
    }, undefined)
  })
}
