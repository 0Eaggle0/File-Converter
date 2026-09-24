import { openSync, closeSync } from 'fs'
import { join, basename, extname } from 'path'

/**
 * Reserves a free output path by actually creating the file with O_EXCL.
 * Two conversions running in parallel can no longer pick the same name and
 * silently overwrite each other's result — the loser of the race gets the
 * next free suffix instead.
 */
export function reserveOutputPath(sourcePath: string, targetExt: string, outputDir: string): string {
  const name = basename(sourcePath, extname(sourcePath))
  for (let counter = 0; counter < 10000; counter++) {
    const candidate = counter === 0
      ? join(outputDir, `${name}.${targetExt}`)
      : join(outputDir, `${name}_${counter}.${targetExt}`)
    try {
      closeSync(openSync(candidate, 'wx'))
      return candidate
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'EEXIST') continue
      throw err
    }
  }
  throw new Error(`Не удалось подобрать имя файла в папке ${outputDir}`)
}
