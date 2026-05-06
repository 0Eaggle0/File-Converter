import { app } from 'electron'
import { join } from 'path'
// eslint-disable-next-line @typescript-eslint/no-var-requires
const ffmpegStaticPath = require('ffmpeg-static') as string

export function getFFmpegPath(): string {
  if (app.isPackaged) {
    return join(process.resourcesPath, 'ffmpeg.exe')
  }
  return ffmpegStaticPath
}
