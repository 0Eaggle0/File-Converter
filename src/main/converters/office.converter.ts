import { readFile, writeFile } from 'fs/promises'
import { getLibreOfficePath } from '../utils/libreoffice-path'
import type { ConversionResult } from '../../renderer/src/types'

async function convertViaLibreOffice(
  inputPath: string,
  targetExt: string,
  outputPath: string,
): Promise<void> {
  // libreoffice-convert uses promisify internally
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const libre = require('libreoffice-convert')
  const convert = require('util').promisify(libre.convert)

  const sofficePath = getLibreOfficePath()
  if (sofficePath) {
    libre.soffice = sofficePath
  }

  const inputBuf = await readFile(inputPath)
  const outputBuf: Buffer = await convert(inputBuf, `.${targetExt}`, undefined)
  await writeFile(outputPath, outputBuf)
}

export async function convertOffice(
  sourcePath: string,
  _sourceExt: string,
  targetExt: string,
  outputPath: string,
  onProgress: (pct: number) => void,
): Promise<ConversionResult> {
  onProgress(10)

  if (!getLibreOfficePath()) {
    return {
      success: false,
      error: 'LibreOffice не установлен. Скачайте с https://www.libreoffice.org/',
    }
  }

  try {
    onProgress(30)
    await convertViaLibreOffice(sourcePath, targetExt, outputPath)
    onProgress(100)
    return { success: true, outputPath }
  } catch (err) {
    return { success: false, error: String(err) }
  }
}
