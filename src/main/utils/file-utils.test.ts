import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, rmSync, existsSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join, basename } from 'path'
import { reserveOutputPath } from './file-utils'

let dir: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'converti-test-'))
})

afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
})

describe('reserveOutputPath', () => {
  it('uses the source name with the target extension', () => {
    const out = reserveOutputPath('C:/somewhere/report.docx', 'pdf', dir)
    expect(basename(out)).toBe('report.pdf')
    expect(existsSync(out)).toBe(true)
  })

  it('never hands the same name to two callers', () => {
    // The old implementation only checked existsSync and created nothing, so two
    // parallel jobs both got "report.pdf" and one result was silently lost.
    const first = reserveOutputPath('C:/a/report.docx', 'pdf', dir)
    const second = reserveOutputPath('C:/b/report.docx', 'pdf', dir)
    expect(first).not.toBe(second)
    expect(basename(second)).toBe('report_1.pdf')
    expect(existsSync(first)).toBe(true)
    expect(existsSync(second)).toBe(true)
  })

  it('steps over files that already exist on disk', () => {
    writeFileSync(join(dir, 'note.txt'), 'x')
    const out = reserveOutputPath('C:/a/note.md', 'txt', dir)
    expect(basename(out)).toBe('note_1.txt')
  })
})
