import { ipcMain, dialog, BrowserWindow } from 'electron'
import { CHANNELS } from './channels'
import { runConversion, cancelConversion } from '../converters'
import { isLibreOfficeAvailable, getLibreOfficePath } from '../utils/libreoffice-path'
import Store from 'electron-store'
import type { ConversionJob } from '../../renderer/src/types'

const store = new Store<{ outputFolder?: string }>()

export function registerHandlers(mainWindow: BrowserWindow): void {
  ipcMain.handle(CHANNELS.CONVERT_FILE, async (_e, job: ConversionJob, outputDir: string) => {
    return runConversion(job, outputDir, (jobId, progress) => {
      mainWindow.webContents.send(CHANNELS.CONVERSION_PROGRESS, { jobId, progress })
    })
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

  ipcMain.on(CHANNELS.WINDOW_CONTROL, (_e, action: 'minimize' | 'maximize' | 'close') => {
    if (action === 'minimize') mainWindow.minimize()
    else if (action === 'maximize') mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize()
    else if (action === 'close') mainWindow.close()
  })
}
