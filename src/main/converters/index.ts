import { unlink } from 'fs/promises'
import { convertImage } from './image.converter'
import { convertDocument } from './document.converter'
import { convertSpreadsheet } from './spreadsheet.converter'
import { convertOffice } from './office.converter'
import { convertAudio, convertVideo } from './media.converter'
import { convertDrawing } from './drawing.converter'
import { reserveOutputPath } from '../utils/file-utils'
import { isSupportedConversion, needsLibreOffice, normalizeExt } from '../../shared/formats'
import { getLibreOfficePath } from '../utils/libreoffice-path'
import type { ConversionJob, ConversionResult } from '../../shared/types'

interface RunningJob {
  /** Stops the underlying process where one exists (ffmpeg). No-op otherwise. */
  abort: () => void
  cancelled: boolean
}

const running = new Map<string, RunningJob>()

function dispatch(
  job: ConversionJob,
  src: string,
  tgt: string,
  outputPath: string,
  progress: (pct: number) => void,
  register: (abort: () => void) => void,
): Promise<ConversionResult> {
  // LibreOffice owns every ODF/RTF/PPTX pair regardless of the source category.
  if (needsLibreOffice(src, tgt) && job.category !== 'drawing') {
    return convertOffice(job.sourcePath, src, tgt, outputPath, progress)
  }

  switch (job.category) {
    case 'image':
      return convertImage(job.sourcePath, tgt, outputPath, progress)

    case 'document':
      return convertDocument(job.sourcePath, src, tgt, outputPath, progress)

    case 'spreadsheet':
      return convertSpreadsheet(job.sourcePath, src, tgt, outputPath, progress)

    case 'presentation':
      return convertOffice(job.sourcePath, src, tgt, outputPath, progress)

    case 'drawing':
      return convertDrawing(job.sourcePath, src, tgt, outputPath, progress)

    case 'audio': {
      const { promise, abort } = convertAudio(job.sourcePath, tgt, outputPath, progress)
      register(abort)
      return promise
    }

    case 'video': {
      const { promise, abort } = convertVideo(job.sourcePath, tgt, outputPath, progress)
      register(abort)
      return promise
    }

    default:
      return Promise.resolve({ success: false, error: `Неизвестная категория: ${job.category}` })
  }
}

async function removeOutput(outputPath: string): Promise<void> {
  await unlink(outputPath).catch(() => undefined)
}

export async function runConversion(
  job: ConversionJob,
  outputDir: string,
  onProgress: (jobId: string, pct: number) => void,
): Promise<ConversionResult> {
  const src = normalizeExt(job.sourceExt)
  const tgt = normalizeExt(job.targetFormat)

  if (!isSupportedConversion(src, tgt)) {
    return { success: false, error: `Конвертация ${src} → ${tgt} не поддерживается` }
  }
  if (needsLibreOffice(src, tgt) && !getLibreOfficePath()) {
    return {
      success: false,
      error: 'LibreOffice не установлен. Скачайте с https://www.libreoffice.org/',
    }
  }

  // Reserved up front with O_EXCL so two parallel jobs cannot claim one name.
  const outputPath = reserveOutputPath(job.sourcePath, tgt, outputDir)
  const progress = (pct: number): void => onProgress(job.id, pct)

  const entry: RunningJob = { abort: () => undefined, cancelled: false }
  running.set(job.id, entry)

  try {
    // Deliberately awaited, never raced against a timer: abandoning the promise
    // would leave the converter running and let it write the output file long
    // after the job was reported as failed. Each converter enforces its own
    // time limit instead.
    const result = await dispatch(job, src, tgt, outputPath, progress, abort => {
      entry.abort = abort
      if (entry.cancelled) abort()
    })

    if (entry.cancelled) {
      await removeOutput(outputPath)
      return { success: false, cancelled: true, error: 'Отменено' }
    }
    if (!result.success) await removeOutput(outputPath)
    return result
  } catch (err) {
    await removeOutput(outputPath)
    return { success: false, error: err instanceof Error ? err.message : String(err) }
  } finally {
    running.delete(job.id)
  }
}

export function cancelConversion(jobId: string): void {
  const entry = running.get(jobId)
  if (!entry) return
  entry.cancelled = true
  entry.abort()
}
