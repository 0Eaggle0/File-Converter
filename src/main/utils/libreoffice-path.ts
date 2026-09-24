import { existsSync } from 'fs'
import { join } from 'path'

function candidatePaths(): string[] {
  const programFiles = process.env.PROGRAMFILES || 'C:\\Program Files'
  const programFilesX86 = process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)'
  return [
    process.env.LIBRE_OFFICE_EXE || '',
    join(programFiles, 'LibreOffice', 'program', 'soffice.exe'),
    join(programFilesX86, 'LibreOffice', 'program', 'soffice.exe'),
    'C:\\Users\\Public\\LibreOffice\\program\\soffice.exe',
    '/usr/bin/soffice',
    '/usr/bin/libreoffice',
    '/Applications/LibreOffice.app/Contents/MacOS/soffice',
  ].filter(Boolean)
}

let cachedPath: string | null | undefined

export function getLibreOfficePath(): string | null {
  if (cachedPath !== undefined) return cachedPath
  cachedPath = candidatePaths().find(p => existsSync(p)) ?? null
  return cachedPath
}
