import type { FormatCategory } from './types'

export interface FormatDefinition {
  ext: string
  category: FormatCategory
  label: string
}

export const FORMAT_REGISTRY: FormatDefinition[] = [
  // Images — only what sharp can actually read AND write.
  // BMP is absent on purpose: sharp 0.33 supports it neither on input nor output.
  { ext: 'avif', category: 'image', label: 'AVIF' },
  { ext: 'png', category: 'image', label: 'PNG' },
  { ext: 'jpg', category: 'image', label: 'JPEG' },
  { ext: 'jpeg', category: 'image', label: 'JPEG' },
  { ext: 'webp', category: 'image', label: 'WEBP' },
  { ext: 'gif', category: 'image', label: 'GIF' },
  { ext: 'tiff', category: 'image', label: 'TIFF' },
  // Documents
  { ext: 'docx', category: 'document', label: 'DOCX' },
  { ext: 'odt', category: 'document', label: 'ODT' },
  { ext: 'pdf', category: 'document', label: 'PDF' },
  { ext: 'txt', category: 'document', label: 'TXT' },
  { ext: 'html', category: 'document', label: 'HTML' },
  { ext: 'rtf', category: 'document', label: 'RTF' },
  // Spreadsheets
  { ext: 'xlsx', category: 'spreadsheet', label: 'XLSX' },
  { ext: 'ods', category: 'spreadsheet', label: 'ODS' },
  { ext: 'csv', category: 'spreadsheet', label: 'CSV' },
  // Presentations
  { ext: 'pptx', category: 'presentation', label: 'PPTX' },
  { ext: 'odp', category: 'presentation', label: 'ODP' },
  // Drawing
  { ext: 'odg', category: 'drawing', label: 'ODG' },
  { ext: 'svg', category: 'drawing', label: 'SVG' },
  // Audio
  { ext: 'mp3', category: 'audio', label: 'MP3' },
  { ext: 'wav', category: 'audio', label: 'WAV' },
  { ext: 'flac', category: 'audio', label: 'FLAC' },
  { ext: 'ogg', category: 'audio', label: 'OGG' },
  { ext: 'aac', category: 'audio', label: 'AAC' },
  // Video
  { ext: 'mp4', category: 'video', label: 'MP4' },
  { ext: 'avi', category: 'video', label: 'AVI' },
  { ext: 'mkv', category: 'video', label: 'MKV' },
  { ext: 'mov', category: 'video', label: 'MOV' },
  { ext: 'webm', category: 'video', label: 'WEBM' },
]

const FORMAT_MAP = new Map(FORMAT_REGISTRY.map(f => [f.ext, f]))

export function normalizeExt(ext: string): string {
  return ext.toLowerCase().replace(/^\./, '')
}

export function getFormatByExt(ext: string): FormatDefinition | undefined {
  return FORMAT_MAP.get(normalizeExt(ext))
}

/**
 * Explicit source → targets matrix for every category where "same category"
 * is not a good enough answer. The renderer offers exactly these pairs and the
 * main process refuses anything outside them, so the UI can no longer advertise
 * a conversion that has no implementation behind it.
 */
const SUPPORT_MATRIX: Record<string, string[]> = {
  // Documents
  docx: ['pdf', 'html', 'txt', 'odt', 'rtf'],
  pdf: ['txt', 'html', 'docx'],
  txt: ['pdf', 'html', 'docx', 'odt', 'rtf'],
  html: ['pdf', 'txt', 'docx', 'odt', 'rtf'],
  odt: ['pdf', 'docx', 'txt', 'html', 'rtf'],
  rtf: ['pdf', 'docx', 'txt', 'html', 'odt'],
  // Spreadsheets
  xlsx: ['csv', 'ods'],
  csv: ['xlsx', 'ods'],
  ods: ['xlsx', 'csv'],
  // Presentations
  pptx: ['odp', 'pdf'],
  odp: ['pptx', 'pdf'],
  // Drawing
  svg: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'tiff', 'avif', 'pdf'],
  odg: ['svg', 'png', 'jpg', 'jpeg', 'pdf'],
}

/** Conversions that need a local LibreOffice install, as source→target pairs. */
const LIBREOFFICE_FORMATS = new Set(['odt', 'ods', 'odp', 'odg', 'rtf', 'pptx'])

export function needsLibreOffice(sourceExt: string, targetExt: string): boolean {
  const src = normalizeExt(sourceExt)
  const tgt = normalizeExt(targetExt)
  if (LIBREOFFICE_FORMATS.has(src) || LIBREOFFICE_FORMATS.has(tgt)) return true
  return false
}

const CROSS_CATEGORY_TARGETS: Partial<Record<FormatCategory, FormatCategory[]>> = {
  video: ['audio'],
}

const ALIASES: [string, string][] = [
  ['jpeg', 'jpg'],
  ['jpg', 'jpeg'],
]

export function getCompatibleTargets(sourceExt: string): FormatDefinition[] {
  const src = getFormatByExt(sourceExt)
  if (!src) return []

  const explicit = SUPPORT_MATRIX[src.ext]
  if (explicit) {
    return explicit
      .map(ext => FORMAT_MAP.get(ext))
      .filter((f): f is FormatDefinition => Boolean(f))
  }

  const allowedCategories: FormatCategory[] = [src.category]
  allowedCategories.push(...(CROSS_CATEGORY_TARGETS[src.category] ?? []))

  return FORMAT_REGISTRY.filter(f => {
    if (f.ext === src.ext) return false
    if (!allowedCategories.includes(f.category)) return false
    if (ALIASES.some(([a, b]) => a === src.ext && b === f.ext)) return false
    return true
  })
}

export function isSupportedConversion(sourceExt: string, targetExt: string): boolean {
  const tgt = normalizeExt(targetExt)
  return getCompatibleTargets(sourceExt).some(f => f.ext === tgt)
}

export const ACCEPTED_EXTENSIONS = [...new Set(FORMAT_REGISTRY.map(f => f.ext))]

export const CATEGORY_LABELS: Record<FormatCategory, string> = {
  image: 'Изображения',
  document: 'Документы',
  spreadsheet: 'Таблицы',
  presentation: 'Презентации',
  drawing: 'Рисунки',
  audio: 'Аудио',
  video: 'Видео',
}
