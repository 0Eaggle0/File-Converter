import { readFile, writeFile } from 'fs/promises'
import * as XLSX from 'xlsx'
import { encodeText } from '../utils/text-encoding'
import type { ConversionResult } from '../../shared/types'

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

    const buf = await readFile(sourcePath)
    const wb = XLSX.read(buf, { type: 'buffer', codepage: 65001 })
    onProgress(50)

    if (!wb.SheetNames.length) {
      return { success: false, error: 'В файле нет ни одного листа' }
    }

    if (tgt === 'csv') {
      // CSV holds a single table, so several sheets are concatenated with a
      // header line instead of being silently dropped.
      const parts = wb.SheetNames.map(name => {
        const csv = XLSX.utils.sheet_to_csv(wb.Sheets[name])
        return wb.SheetNames.length > 1 ? `# ${name}\n${csv}` : csv
      })
      // BOM: without it Excel reads a UTF-8 CSV as the system ANSI codepage
      // and shows Cyrillic text as mojibake.
      await writeFile(outputPath, encodeText(parts.join('\n'), true))
      onProgress(100)
      return { success: true, outputPath }
    }

    if (tgt === 'xlsx') {
      XLSX.writeFile(wb, outputPath, { bookType: 'xlsx' })
      onProgress(100)
      return { success: true, outputPath }
    }

    return { success: false, error: `Конвертация ${src} → ${tgt} не поддерживается` }
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : String(err) }
  }
}
