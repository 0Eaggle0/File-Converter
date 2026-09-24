import sharp from 'sharp'
import type { ConversionResult } from '../../shared/types'

/**
 * Formats sharp can actually write. BMP is absent on purpose — sharp 0.33
 * supports it neither as input nor as output, so it must not be offered at all.
 */
const SHARP_OUTPUT: Record<string, keyof sharp.FormatEnum | 'avif'> = {
  jpg: 'jpeg', jpeg: 'jpeg', png: 'png', webp: 'webp',
  avif: 'avif', gif: 'gif', tiff: 'tiff',
}

export function toSharpFormat(ext: string): string | undefined {
  return SHARP_OUTPUT[ext.toLowerCase()]
}

export async function convertImage(
  sourcePath: string,
  targetExt: string,
  outputPath: string,
  onProgress: (pct: number) => void,
): Promise<ConversionResult> {
  const fmt = toSharpFormat(targetExt)
  if (!fmt) return { success: false, error: `Неподдерживаемый формат изображения: ${targetExt}` }

  onProgress(10)
  try {
    await sharp(sourcePath)
      .toFormat(fmt as keyof sharp.FormatEnum)
      .withMetadata()
      .toFile(outputPath)
    onProgress(100)
    return { success: true, outputPath }
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : String(err) }
  }
}
