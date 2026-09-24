import { contextBridge, ipcRenderer, webUtils } from 'electron'
import { CHANNELS } from '../main/ipc/channels'
import type {
  ConversionJob,
  ConversionResult,
  FileInfo,
  ProgressEvent,
  LibreOfficeStatus,
} from '../shared/types'

const api = {
  convertFile: (job: ConversionJob, outputDir: string): Promise<ConversionResult> =>
    ipcRenderer.invoke(CHANNELS.CONVERT_FILE, job, outputDir),

  cancelConversion: (jobId: string): void =>
    ipcRenderer.send(CHANNELS.CANCEL_CONVERSION, jobId),

  selectOutputFolder: (): Promise<string | null> =>
    ipcRenderer.invoke(CHANNELS.SELECT_OUTPUT_FOLDER),

  selectFiles: (): Promise<string[]> =>
    ipcRenderer.invoke(CHANNELS.SELECT_FILES),

  getFileInfo: (paths: string[]): Promise<FileInfo[]> =>
    ipcRenderer.invoke(CHANNELS.GET_FILE_INFO, paths),

  getPathForFile: (file: File): string =>
    webUtils.getPathForFile(file),

  getOutputFolder: (): Promise<string | null> =>
    ipcRenderer.invoke(CHANNELS.GET_OUTPUT_FOLDER),

  getLibreOfficeStatus: (): Promise<LibreOfficeStatus> =>
    ipcRenderer.invoke(CHANNELS.GET_LIBREOFFICE_STATUS),

  onProgress: (cb: (event: ProgressEvent) => void): (() => void) => {
    const handler = (_e: Electron.IpcRendererEvent, data: ProgressEvent): void => cb(data)
    ipcRenderer.on(CHANNELS.CONVERSION_PROGRESS, handler)
    return () => ipcRenderer.off(CHANNELS.CONVERSION_PROGRESS, handler)
  },

  windowControl: (action: 'minimize' | 'maximize' | 'close'): void =>
    ipcRenderer.send(CHANNELS.WINDOW_CONTROL, action),

  openOutputFolder: (): Promise<string> =>
    ipcRenderer.invoke(CHANNELS.OPEN_OUTPUT_FOLDER),
}

export type Api = typeof api

contextBridge.exposeInMainWorld('api', api)
