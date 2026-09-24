import { readFile } from 'fs/promises'
import sharp from 'sharp'
import { getLibreOfficePath } from '../utils/libreoffice-path'
import { convertOffice } from './office.converter'
import { toSharpFormat } from './image.converter'
import { htmlToPdf } from '../utils/html-to-pdf'
import type { ConversionResult } from '../../shared/types'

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

  if (src === 'svg') {
    // sharp rasterises SVG into every format it can write — previously only
    // png/jpg/webp were handled here and the rest fell through to LibreOffice,
    // which cannot produce them either.
    const fmt = toSharpFormat(tgt)
    if (fmt) {
      try {
        await sharp(sourcePath).toFormat(fmt as keyof sharp.FormatEnum).toFile(outputPath)
        onProgress(100)
        return { success: true, outputPath }
      } catch (err) {
        return { success: false, error: err instanceof Error ? err.message : String(err) }
      }
    }

    if (tgt === 'pdf') {
      try {
        const svg = await readFile(sourcePath, 'utf8')
        await htmlToPdf(svg, outputPath, 'body{margin:0}svg{max-width:100%}')
        onProgress(100)
        return { success: true, outputPath }
      } catch (err) {
        return { success: false, error: err instanceof Error ? err.message : String(err) }
      }
    }
  }

  if (!getLibreOfficePath()) {
    return {
      success: false,
      error: 'LibreOffice не установлен. Скачайте с https://www.libreoffice.org/',
    }
  }

  return convertOffice(sourcePath, src, tgt, outputPath, onProgress)
}
