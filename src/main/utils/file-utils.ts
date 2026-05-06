import { existsSync } from 'fs'
import { join, basename, extname } from 'path'

export function resolveOutputPath(sourcePath: string, targetExt: string, outputDir: string): string {
  const name = basename(sourcePath, extname(sourcePath))
  let candidate = join(outputDir, `${name}.${targetExt}`)
  let counter = 1
  while (existsSync(candidate)) {
    candidate = join(outputDir, `${name}_${counter}.${targetExt}`)
    counter++
  }
  return candidate
}
