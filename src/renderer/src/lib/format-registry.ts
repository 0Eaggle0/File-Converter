import type { FormatCategory } from '../types'

export interface FormatDefinition {
  ext: string
  category: FormatCategory
  label: string
  requiresLibreOffice?: boolean
}

export const FORMAT_REGISTRY: FormatDefinition[] = [
  // Images
  { ext: 'avif',  category: 'image', label: 'AVIF' },
  { ext: 'png',   category: 'image', label: 'PNG' },
  { ext: 'jpg',   category: 'image', label: 'JPEG' },
  { ext: 'jpeg',  category: 'image', label: 'JPEG' },
  { ext: 'webp',  category: 'image', label: 'WEBP' },
  { ext: 'gif',   category: 'image', label: 'GIF' },
  { ext: 'tiff',  category: 'image', label: 'TIFF' },
  { ext: 'bmp',   category: 'image', label: 'BMP' },
  // Documents
  { ext: 'docx',  category: 'document', label: 'DOCX' },
  { ext: 'odt',   category: 'document', label: 'ODT',  requiresLibreOffice: true },
  { ext: 'pdf',   category: 'document', label: 'PDF' },
  { ext: 'txt',   category: 'document', label: 'TXT' },
  { ext: 'html',  category: 'document', label: 'HTML' },
  { ext: 'rtf',   category: 'document', label: 'RTF',  requiresLibreOffice: true },
  // Spreadsheets
  { ext: 'xlsx',  category: 'spreadsheet', label: 'XLSX' },
  { ext: 'ods',   category: 'spreadsheet', label: 'ODS', requiresLibreOffice: true },
  { ext: 'csv',   category: 'spreadsheet', label: 'CSV' },
  // Presentations
  { ext: 'pptx',  category: 'presentation', label: 'PPTX', requiresLibreOffice: true },
  { ext: 'odp',   category: 'presentation', label: 'ODP',  requiresLibreOffice: true },
  // Drawing
  { ext: 'odg',   category: 'drawing', label: 'ODG', requiresLibreOffice: true },
  { ext: 'svg',   category: 'drawing', label: 'SVG' },
  // Audio
  { ext: 'mp3',   category: 'audio', label: 'MP3' },
  { ext: 'wav',   category: 'audio', label: 'WAV' },
  { ext: 'flac',  category: 'audio', label: 'FLAC' },
  { ext: 'ogg',   category: 'audio', label: 'OGG' },
  { ext: 'aac',   category: 'audio', label: 'AAC' },
  // Video
  { ext: 'mp4',   category: 'video', label: 'MP4' },
  { ext: 'avi',   category: 'video', label: 'AVI' },
  { ext: 'mkv',   category: 'video', label: 'MKV' },
  { ext: 'mov',   category: 'video', label: 'MOV' },
  { ext: 'webm',  category: 'video', label: 'WEBM' },
]

export const FORMAT_MAP = new Map(FORMAT_REGISTRY.map(f => [f.ext, f]))

export function getFormatByExt(ext: string): FormatDefinition | undefined {
  return FORMAT_MAP.get(ext.toLowerCase().replace(/^\./, ''))
}

const CROSS_CATEGORY_TARGETS: Partial<Record<FormatCategory, FormatCategory[]>> = {
  video: ['audio'],
  drawing: ['image'],
}

const BLOCKED_PAIRS: [string, string][] = [
  ['jpeg', 'jpg'],
  ['jpg', 'jpeg'],
]

export function getCompatibleTargets(sourceExt: string): FormatDefinition[] {
  const src = getFormatByExt(sourceExt)
  if (!src) return []

  const allowedCategories: FormatCategory[] = [src.category]
  const extra = CROSS_CATEGORY_TARGETS[src.category]
  if (extra) allowedCategories.push(...extra)

  return FORMAT_REGISTRY.filter(f => {
    if (f.ext === src.ext) return false
    if (!allowedCategories.includes(f.category)) return false
    if (BLOCKED_PAIRS.some(([a, b]) => a === src.ext && b === f.ext)) return false
    return true
  })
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
