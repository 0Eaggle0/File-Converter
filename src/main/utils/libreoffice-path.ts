import { existsSync } from 'fs'

const CANDIDATE_PATHS = [
  'C:\\Program Files\\LibreOffice\\program\\soffice.exe',
  'C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe',
  'C:\\Users\\Public\\LibreOffice\\program\\soffice.exe',
]

let cachedPath: string | null | undefined = undefined

export function getLibreOfficePath(): string | null {
  if (cachedPath !== undefined) return cachedPath

  for (const p of CANDIDATE_PATHS) {
    if (existsSync(p)) {
      cachedPath = p
      return p
    }
  }

  cachedPath = null
  return null
}

export function isLibreOfficeAvailable(): boolean {
  return getLibreOfficePath() !== null
}
