import { readFile, writeFile } from 'fs/promises'
import { promisify } from 'util'
import { getLibreOfficePath } from '../utils/libreoffice-path'
import type { ConversionResult } from '../../shared/types'

const libre = require('libreoffice-convert')
const convertWithOptions = promisify(libre.convertWithOptions) as (
  document: Buffer,
  format: string,
  filter: string | undefined,
  options: { sofficeBinaryPaths?: string[]; execOptions?: { timeout: number } },
) => Promise<Buffer>

/** soffice occasionally wedges on a broken document; kill it rather than hang the job. */
const SOFFICE_TIMEOUT_MS = 10 * 60 * 1000

export async function convertViaLibreOffice(
  inputPath: string,
  targetExt: string,
  outputPath: string,
): Promise<void> {
  const sofficePath = getLibreOfficePath()
  const inputBuf = await readFile(inputPath)
  // The binary path must be handed to the library explicitly: libreoffice-convert
  // has no `soffice` property, it only looks at its own hardcoded list or at
  // options.sofficeBinaryPaths. Without this, an install outside Program Files
  // was reported as available and then failed with "Could not find soffice binary".
  const outputBuf = await convertWithOptions(inputBuf, `.${targetExt}`, undefined, {
    ...(sofficePath ? { sofficeBinaryPaths: [sofficePath] } : {}),
    execOptions: { timeout: SOFFICE_TIMEOUT_MS },
  })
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
    return { success: false, error: describeError(err) }
  }
}

function describeError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err)
  if (msg.includes('Could not find soffice')) {
    return 'LibreOffice не найден. Установите его с https://www.libreoffice.org/'
  }
  return `LibreOffice не смог обработать файл: ${msg}`
}
