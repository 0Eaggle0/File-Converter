import { readFile, writeFile } from 'fs/promises'
import * as XLSX from 'xlsx'
import type { ConversionResult } from '../../renderer/src/types'

export async function convertSpreadsheet(
  sourcePath: string,
  sourceExt: string,
  targetExt: string,
  outputPath: string,
  onProgress: (pct: number) => void,
): Promise<ConversionResult> {
  onProgress(10)
  try {
    const src = sourceExt.toLowerCase()
    const tgt = targetExt.toLowerCase()

    if ((src === 'xlsx' || src === 'csv') && (tgt === 'xlsx' || tgt === 'csv')) {
      const buf = await readFile(sourcePath)
      const wb = XLSX.read(buf, { type: 'buffer' })
      onProgress(50)
      const sheet = wb.Sheets[wb.SheetNames[0]]

      if (tgt === 'csv') {
        const csv = XLSX.utils.sheet_to_csv(sheet)
        await writeFile(outputPath, csv, 'utf8')
      } else {
        XLSX.writeFile(wb, outputPath)
      }
      onProgress(100)
      return { success: true, outputPath }
    }

    return { success: false, error: `Unsupported spreadsheet conversion: ${src} → ${tgt}. Use LibreOffice for ODS conversions.` }
  } catch (err) {
    return { success: false, error: String(err) }
  }
}
