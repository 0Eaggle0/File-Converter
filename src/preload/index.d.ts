import type { ConversionJob, ConversionResult, ProgressEvent, LibreOfficeStatus } from '../shared/types'

declare global {
  interface Window {
    api: {
      convertFile(job: ConversionJob, outputDir: string): Promise<ConversionResult>
      cancelConversion(jobId: string): void
      selectOutputFolder(): Promise<string | null>
      selectFiles(): Promise<string[]>
      getPathForFile(file: File): string
      getOutputFolder(): Promise<string | null>
      getLibreOfficeStatus(): Promise<LibreOfficeStatus>
      onProgress(cb: (event: ProgressEvent) => void): () => void
      windowControl(action: 'minimize' | 'maximize' | 'close'): void
    }
  }
}
