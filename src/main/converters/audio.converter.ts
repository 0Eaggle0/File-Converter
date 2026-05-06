import Ffmpeg from 'fluent-ffmpeg'
import { getFFmpegPath } from '../utils/ffmpeg-path'
import type { ConversionResult } from '../../renderer/src/types'

const AUDIO_CODEC: Record<string, string[]> = {
  mp3:  ['-codec:a', 'libmp3lame', '-b:a', '192k'],
  aac:  ['-codec:a', 'aac', '-b:a', '192k'],
  flac: ['-codec:a', 'flac'],
  ogg:  ['-codec:a', 'libvorbis', '-q:a', '6'],
  wav:  ['-codec:a', 'pcm_s16le'],
}

export function convertAudio(
  sourcePath: string,
  targetExt: string,
  outputPath: string,
  onProgress: (pct: number) => void,
): { promise: Promise<ConversionResult>; cancel: () => void } {
  const tgt = targetExt.toLowerCase()
  const codecArgs = AUDIO_CODEC[tgt]

  let cmd: Ffmpeg.FfmpegCommand | null = null

  const promise = new Promise<ConversionResult>((resolve) => {
    if (!codecArgs) {
      resolve({ success: false, error: `Unsupported audio format: ${tgt}` })
      return
    }

    cmd = Ffmpeg(sourcePath)
      .setFfmpegPath(getFFmpegPath())
      .outputOptions(codecArgs)
      .output(outputPath)
      .on('progress', ({ percent }) => onProgress(Math.min(Math.round(percent ?? 0), 99)))
      .on('end', () => resolve({ success: true, outputPath }))
      .on('error', (err) => resolve({ success: false, error: err.message }))
    cmd.run()
  })

  return { promise, cancel: () => cmd?.kill('SIGTERM') }
}
