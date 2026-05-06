import { ipcMain, dialog, shell, BrowserWindow } from 'electron'
import { CHANNELS } from './channels'
import { runConversion, cancelConversion } from '../converters'
import { isLibreOfficeAvailable, getLibreOfficePath } from '../utils/libreoffice-path'
import Store from 'electron-store'
import type { ConversionJob } from '../../shared/types'

const store = new Store<{ outputFolder?: string }>()

export function registerHandlers(mainWindow: BrowserWindow): void {
  ipcMain.handle(CHANNELS.CONVERT_FILE, async (_e, job: ConversionJob, outputDir: string) => {
    try {
      return await runConversion(job, outputDir, (jobId, progress) => {
        mainWindow.webContents.send(CHANNELS.CONVERSION_PROGRESS, { jobId, progress })
      })
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.on(CHANNELS.CANCEL_CONVERSION, (_e, jobId: string) => {
    cancelConversion(jobId)
  })

  ipcMain.handle(CHANNELS.SELECT_OUTPUT_FOLDER, async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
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
    const SUPPORTED_EXTENSIONS = [
      'avif', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'tiff', 'bmp',
      'docx', 'odt', 'pdf', 'txt', 'html', 'rtf',
      'xlsx', 'ods', 'csv',
      'pptx', 'odp',
      'odg', 'svg',
      'mp3', 'wav', 'flac', 'ogg', 'aac',
      'mp4', 'avi', 'mkv', 'mov', 'webm',
    ]
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile', 'multiSelections'],
      title: 'Выберите файлы для конвертации',
      filters: [
        { name: 'Поддерживаемые файлы', extensions: SUPPORTED_EXTENSIONS },
        { name: 'Все файлы', extensions: ['*'] },
      ],
    })
    if (!result.canceled) return result.filePaths
    return []
  })

  ipcMain.handle(CHANNELS.GET_OUTPUT_FOLDER, () => {
    return store.get('outputFolder') ?? null
  })

  ipcMain.handle(CHANNELS.SET_OUTPUT_FOLDER, (_e, folder: string) => {
    store.set('outputFolder', folder)
  })

  ipcMain.handle(CHANNELS.GET_LIBREOFFICE_STATUS, () => ({
    available: isLibreOfficeAvailable(),
    path: getLibreOfficePath() ?? undefined,
  }))

  ipcMain.handle(CHANNELS.OPEN_OUTPUT_FOLDER, (_e, folderPath: string) => {
    return shell.openPath(folderPath)
  })

  ipcMain.on(CHANNELS.WINDOW_CONTROL, (_e, action: 'minimize' | 'maximize' | 'close') => {
    if (action === 'minimize') mainWindow.minimize()
    else if (action === 'maximize') mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize()
    else if (action === 'close') mainWindow.close()
  })
}
