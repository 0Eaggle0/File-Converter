import type { ConversionJob, ConversionResult, ProgressEvent, LibreOfficeStatus } from '../renderer/src/types'

declare global {
  interface Window {
    api: {
      convertFile(job: ConversionJob, outputDir: string): Promise<ConversionResult>
      cancelConversion(jobId: string): void
      selectOutputFolder(): Promise<string | null>
      getOutputFolder(): Promise<string | null>
      getLibreOfficeStatus(): Promise<LibreOfficeStatus>
      onProgress(cb: (event: ProgressEvent) => void): () => void
      windowControl(action: 'minimize' | 'maximize' | 'close'): void
    }
  }
}
