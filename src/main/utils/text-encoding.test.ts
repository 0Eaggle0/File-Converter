import { describe, it, expect, afterAll } from 'vitest'
import { writeFileSync, rmSync, mkdtempSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { readTextFile, encodeText } from './text-encoding'

const dir = mkdtempSync(join(tmpdir(), 'converti-enc-'))
afterAll(() => rmSync(dir, { recursive: true, force: true }))

function write(name: string, bytes: Buffer): string {
  const path = join(dir, name)
  writeFileSync(path, bytes)
  return path
}

describe('readTextFile', () => {
  it('reads UTF-8', async () => {
    const path = write('utf8.txt', Buffer.from('Привет, мир', 'utf8'))
    expect(await readTextFile(path)).toBe('Привет, мир')
  })

  it('strips a UTF-8 BOM', async () => {
    const path = write('bom.txt', Buffer.from('﻿Привет', 'utf8'))
    expect(await readTextFile(path)).toBe('Привет')
  })

  it('falls back to windows-1251 for Cyrillic text that is not valid UTF-8', async () => {
    // "Привет" in cp1251 — Node's utf8 decoder would turn this into U+FFFD soup.
    const cp1251 = Buffer.from([0xcf, 0xf0, 0xe8, 0xe2, 0xe5, 0xf2])
    const path = write('cp1251.txt', cp1251)
    expect(await readTextFile(path)).toBe('Привет')
  })

  it('handles an empty file', async () => {
    const path = write('empty.txt', Buffer.alloc(0))
    expect(await readTextFile(path)).toBe('')
  })
})

describe('encodeText', () => {
  it('writes plain UTF-8 by default', () => {
    expect(encodeText('a')).toEqual(Buffer.from('a', 'utf8'))
  })

  it('prepends a BOM on request, which Excel needs for Cyrillic CSV', () => {
    expect(encodeText('a', true).subarray(0, 3)).toEqual(Buffer.from([0xef, 0xbb, 0xbf]))
  })
})
