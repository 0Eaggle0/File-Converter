export type FormatCategory = 'image' | 'document' | 'spreadsheet' | 'presentation' | 'drawing' | 'audio' | 'video'

export type ConversionStatus = 'waiting' | 'converting' | 'done' | 'failed' | 'cancelled'

export type AppStatus = 'idle' | 'queued' | 'converting' | 'complete'

export interface ConversionJob {
  id: string
  sourcePath: string
  sourceExt: string
  category: FormatCategory
  targetFormat: string
  status: ConversionStatus
  progress: number
  outputPath?: string
  errorMessage?: string
  fileSize: number
  fileName: string
}

export interface ConversionResult {
  success: boolean
  outputPath?: string
  error?: string
  /** Set when the job stopped because the user cancelled it, not because it broke. */
  cancelled?: boolean
}

export interface ProgressEvent {
  jobId: string
  progress: number
}

export interface FileInfo {
  path: string
  size: number
}

export interface LibreOfficeStatus {
  available: boolean
  path?: string
}
