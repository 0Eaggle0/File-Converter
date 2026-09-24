import Ffmpeg from 'fluent-ffmpeg'
import { getFFmpegPath } from '../utils/ffmpeg-path'
import type { ConversionResult } from '../../shared/types'

const AUDIO_CODEC: Record<string, string[]> = {
  mp3:  ['-codec:a', 'libmp3lame', '-b:a', '192k'],
  aac:  ['-codec:a', 'aac', '-b:a', '192k'],
  flac: ['-codec:a', 'flac'],
  ogg:  ['-codec:a', 'libvorbis', '-q:a', '6'],
  wav:  ['-codec:a', 'pcm_s16le'],
}

const VIDEO_OPTIONS: Record<string, string[]> = {
  mp4:  ['-codec:v', 'libx264', '-crf', '23', '-codec:a', 'aac'],
  webm: ['-codec:v', 'libvpx-vp9', '-crf', '33', '-b:v', '0', '-codec:a', 'libopus'],
  // Matroska takes almost any codec, so remux without re-encoding when possible.
  mkv:  ['-codec:v', 'copy', '-codec:a', 'copy'],
  avi:  ['-codec:v', 'libxvid', '-codec:a', 'libmp3lame'],
  mov:  ['-codec:v', 'libx264', '-crf', '23', '-codec:a', 'aac'],
}

const AUDIO_EXTRACT_OPTIONS: Record<string, string[]> = Object.fromEntries(
  Object.entries(AUDIO_CODEC).map(([ext, args]) => [ext, ['-vn', ...args]]),
)

export interface MediaTask {
  promise: Promise<ConversionResult>
  abort: () => void
}

/** ffmpeg reports percent as NaN when the source has no known duration. */
export function clampPercent(percent: number | undefined): number {
  if (typeof percent !== 'number' || !Number.isFinite(percent)) return 0
  return Math.min(Math.max(Math.round(percent), 0), 99)
}

export function convertAudio(
  sourcePath: string,
  targetExt: string,
  outputPath: string,
  onProgress: (pct: number) => void,
): MediaTask {
  const tgt = targetExt.toLowerCase()
  return run(sourcePath, outputPath, AUDIO_CODEC[tgt], onProgress, `аудиоформат: ${tgt}`)
}

export function convertVideo(
  sourcePath: string,
  targetExt: string,
  outputPath: string,
  onProgress: (pct: number) => void,
): MediaTask {
  const tgt = targetExt.toLowerCase()
  const options = VIDEO_OPTIONS[tgt] ?? AUDIO_EXTRACT_OPTIONS[tgt]
  return run(sourcePath, outputPath, options, onProgress, `формат видео: ${tgt}`)
}

function run(
  sourcePath: string,
  outputPath: string,
  options: string[] | undefined,
  onProgress: (pct: number) => void,
  what: string,
): MediaTask {
  let cmd: Ffmpeg.FfmpegCommand | null = null
  let aborted = false

  const abort = (): void => {
    aborted = true
    cmd?.kill('SIGKILL')
  }

  const promise = new Promise<ConversionResult>((resolve) => {
    if (!options) {
      resolve({ success: false, error: `Неподдерживаемый ${what}` })
      return
    }

    cmd = Ffmpeg(sourcePath)
      .setFfmpegPath(getFFmpegPath())
      .outputOptions(options)
      .output(outputPath)
      .on('progress', ({ percent }) => onProgress(clampPercent(percent)))
      .on('end', () => resolve({ success: true, outputPath }))
      .on('error', (err) =>
        resolve(
          aborted
            ? { success: false, cancelled: true, error: 'Отменено' }
            : { success: false, error: `ffmpeg: ${err.message}` },
        ),
      )
    cmd.run()
  })

  return { promise, abort }
}
