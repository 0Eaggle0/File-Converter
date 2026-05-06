import sharp from 'sharp'
import { getLibreOfficePath } from '../utils/libreoffice-path'
import { convertOffice } from './office.converter'
import type { ConversionResult } from '../../renderer/src/types'

const IMAGE_FORMATS = new Set(['png', 'jpg', 'jpeg', 'webp'])

export async function convertDrawing(
  sourcePath: string,
  sourceExt: string,
  targetExt: string,
  outputPath: string,
  onProgress: (pct: number) => void,
): Promise<ConversionResult> {
  const src = sourceExt.toLowerCase()
  const tgt = targetExt.toLowerCase()
  onProgress(10)

  // SVG → raster via Sharp (no LibreOffice needed)
  if (src === 'svg' && IMAGE_FORMATS.has(tgt)) {
    try {
      type SharpFormat = 'png' | 'jpeg' | 'webp'
      const fmt = (tgt === 'jpg' ? 'jpeg' : tgt) as SharpFormat
      await sharp(sourcePath).toFormat(fmt).toFile(outputPath)
      onProgress(100)
      return { success: true, outputPath }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  }

  // SVG → PDF via Electron printToPDF
  if (src === 'svg' && tgt === 'pdf') {
    // Re-use document converter path via HTML wrapping
    const { BrowserWindow } = await import('electron')
    const { readFile, writeFile } = await import('fs/promises')
    try {
      const svgContent = await readFile(sourcePath, 'utf8')
      const html = `<!DOCTYPE html><html><body style="margin:0">${svgContent}</body></html>`
      const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true } })
      await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`)
      const pdfBuf = await win.webContents.printToPDF({ printBackground: true })
      win.destroy()
      await writeFile(outputPath, pdfBuf)
      onProgress(100)
      return { success: true, outputPath }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  }

  // ODG → anything (requires LibreOffice)
  if (!getLibreOfficePath()) {
    return {
      success: false,
      error: 'LibreOffice не установлен. Скачайте с https://www.libreoffice.org/',
    }
  }

  return convertOffice(sourcePath, src, tgt, outputPath, onProgress)
}
