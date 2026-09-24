import { readFile } from 'fs/promises'

/** U+FEFF, spelled numerically so no invisible character ends up in the source. */
const BOM_CHAR = String.fromCharCode(0xfeff)

/** The bytes a UTF-8 BOM is made of. */
const UTF8_BOM = [0xef, 0xbb, 0xbf]

function hasUtf8Bom(buf: Buffer): boolean {
  return buf.length >= 3 && UTF8_BOM.every((b, i) => buf[i] === b)
}

/**
 * Strict UTF-8 validation. Node's 'utf8' decoder never fails — it silently
 * replaces bad bytes with U+FFFD — so cp1251 text decodes to mojibake instead
 * of an error. We check the byte structure ourselves.
 */
function isValidUtf8(buf: Buffer): boolean {
  let i = 0
  while (i < buf.length) {
    const b = buf[i]
    let extra: number
    if (b <= 0x7f) extra = 0
    else if (b >= 0xc2 && b <= 0xdf) extra = 1
    else if (b >= 0xe0 && b <= 0xef) extra = 2
    else if (b >= 0xf0 && b <= 0xf4) extra = 3
    else return false

    if (i + extra >= buf.length && extra > 0) return false
    for (let k = 1; k <= extra; k++) {
      if ((buf[i + k] & 0xc0) !== 0x80) return false
    }
    i += extra + 1
  }
  return true
}

/**
 * Reads a text file, falling back to windows-1251 when the bytes are not valid
 * UTF-8. Covers the common Russian case; anything more exotic would need a real
 * charset detector.
 */
export async function readTextFile(path: string): Promise<string> {
  const buf = await readFile(path)
  if (hasUtf8Bom(buf)) return buf.subarray(3).toString('utf8')
  if (isValidUtf8(buf)) return buf.toString('utf8')
  return new TextDecoder('windows-1251').decode(buf)
}

/**
 * Writes UTF-8 text. `bom` prepends U+FEFF, which Excel needs in order to read
 * a CSV with Cyrillic text as UTF-8 instead of the system ANSI codepage.
 */
export function encodeText(text: string, bom = false): Buffer {
  return Buffer.from(bom ? BOM_CHAR + text : text, 'utf8')
}
