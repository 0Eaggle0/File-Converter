import Ffmpeg from 'fluent-ffmpeg'
import { getFFmpegPath } from '../utils/ffmpeg-path'
import type { ConversionResult } from '../../renderer/src/types'

const VIDEO_OPTIONS: Record<string, string[]> = {
  mp4:  ['-codec:v', 'libx264', '-crf', '23', '-codec:a', 'aac'],
  webm: ['-codec:v', 'libvpx-vp9', '-crf', '33', '-b:v', '0', '-codec:a', 'libopus'],
  mkv:  ['-codec:v', 'copy', '-codec:a', 'copy'],
  avi:  ['-codec:v', 'libxvid', '-codec:a', 'libmp3lame'],
  mov:  ['-codec:v', 'libx264', '-crf', '23', '-codec:a', 'aac'],
}

const AUDIO_EXTRACT_OPTIONS: Record<string, string[]> = {
  mp3:  ['-vn', '-codec:a', 'libmp3lame', '-b:a', '192k'],
  aac:  ['-vn', '-codec:a', 'aac', '-b:a', '192k'],
  flac: ['-vn', '-codec:a', 'flac'],
  ogg:  ['-vn', '-codec:a', 'libvorbis', '-q:a', '6'],
  wav:  ['-vn', '-codec:a', 'pcm_s16le'],
}

export function convertVideo(
  sourcePath: string,
  targetExt: string,
  outputPath: string,
  onProgress: (pct: number) => void,
): { promise: Promise<ConversionResult>; cancel: () => void } {
  const tgt = targetExt.toLowerCase()
  const options = VIDEO_OPTIONS[tgt] ?? AUDIO_EXTRACT_OPTIONS[tgt]

  let cmd: Ffmpeg.FfmpegCommand | null = null

  const promise = new Promise<ConversionResult>((resolve) => {
    if (!options) {
      resolve({ success: false, error: `Unsupported video target format: ${tgt}` })
      return
    }

    cmd = Ffmpeg(sourcePath)
      .setFfmpegPath(getFFmpegPath())
      .outputOptions(options)
      .output(outputPath)
      .on('progress', ({ percent }) => onProgress(Math.min(Math.round(percent ?? 0), 99)))
      .on('end', () => resolve({ success: true, outputPath }))
      .on('error', (err) => resolve({ success: false, error: err.message }))
    cmd.run()
  })

  return { promise, cancel: () => cmd?.kill('SIGTERM') }
}
