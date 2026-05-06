import sharp from 'sharp'
import type { ConversionResult } from '../../renderer/src/types'

type SharpFormat = 'jpeg' | 'png' | 'webp' | 'avif' | 'gif' | 'tiff' | 'bmp'

const FORMAT_MAP: Record<string, SharpFormat> = {
  jpg: 'jpeg', jpeg: 'jpeg', png: 'png', webp: 'webp',
  avif: 'avif', gif: 'gif', tiff: 'tiff', bmp: 'bmp',
}

export async function convertImage(
  sourcePath: string,
  targetExt: string,
  outputPath: string,
  onProgress: (pct: number) => void,
): Promise<ConversionResult> {
  const fmt = FORMAT_MAP[targetExt.toLowerCase()]
  if (!fmt) return { success: false, error: `Unsupported image format: ${targetExt}` }

  onProgress(10)
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await sharp(sourcePath).toFormat(fmt as any).withMetadata().toFile(outputPath)
    onProgress(100)
    return { success: true, outputPath }
  } catch (err) {
    return { success: false, error: String(err) }
  }
}
