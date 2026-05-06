import { convertImage } from './image.converter'
import { convertDocument } from './document.converter'
import { convertSpreadsheet } from './spreadsheet.converter'
import { convertOffice } from './office.converter'
import { convertAudio } from './audio.converter'
import { convertVideo } from './video.converter'
import { convertDrawing } from './drawing.converter'
import { resolveOutputPath } from '../utils/file-utils'
import type { ConversionJob, ConversionResult } from '../../renderer/src/types'

const OFFICE_FORMATS = new Set(['odt', 'ods', 'odp', 'pptx', 'rtf'])
const cancelMap = new Map<string, () => void>()

export async function runConversion(
  job: ConversionJob,
  outputDir: string,
  onProgress: (jobId: string, pct: number) => void,
): Promise<ConversionResult> {
  const outputPath = resolveOutputPath(job.sourcePath, job.targetFormat, outputDir)
  const progress = (pct: number): void => onProgress(job.id, pct)

  switch (job.category) {
    case 'image':
      return convertImage(job.sourcePath, job.targetFormat, outputPath, progress)

    case 'document':
      if (OFFICE_FORMATS.has(job.sourceExt) || OFFICE_FORMATS.has(job.targetFormat)) {
        return convertOffice(job.sourcePath, job.sourceExt, job.targetFormat, outputPath, progress)
      }
      return convertDocument(job.sourcePath, job.sourceExt, job.targetFormat, outputPath, progress)

    case 'spreadsheet':
      if (job.sourceExt === 'ods' || job.targetFormat === 'ods') {
        return convertOffice(job.sourcePath, job.sourceExt, job.targetFormat, outputPath, progress)
      }
      return convertSpreadsheet(job.sourcePath, job.sourceExt, job.targetFormat, outputPath, progress)

    case 'presentation':
      return convertOffice(job.sourcePath, job.sourceExt, job.targetFormat, outputPath, progress)

    case 'drawing':
      return convertDrawing(job.sourcePath, job.sourceExt, job.targetFormat, outputPath, progress)

    case 'audio': {
      const { promise, cancel } = convertAudio(job.sourcePath, job.targetFormat, outputPath, progress)
      cancelMap.set(job.id, cancel)
      const result = await promise
      cancelMap.delete(job.id)
      return result
    }

    case 'video': {
      const { promise, cancel } = convertVideo(job.sourcePath, job.targetFormat, outputPath, progress)
      cancelMap.set(job.id, cancel)
      const result = await promise
      cancelMap.delete(job.id)
      return result
    }

    default:
      return { success: false, error: 'Unknown category' }
  }
}

export function cancelConversion(jobId: string): void {
  cancelMap.get(jobId)?.()
  cancelMap.delete(jobId)
}
