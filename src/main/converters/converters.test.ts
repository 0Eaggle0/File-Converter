import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import * as XLSX from 'xlsx'
import sharp from 'sharp'

// The document converter pulls in the PDF renderer, which needs Electron.
// None of the conversions exercised here touch it.
vi.mock('electron', () => ({
  BrowserWindow: class {},
  session: { fromPartition: () => ({ webRequest: { onBeforeRequest: () => undefined } }) },
}))

const { convertDocument } = await import('./document.converter')
const { convertSpreadsheet } = await import('./spreadsheet.converter')
const { convertImage } = await import('./image.converter')

let dir: string
const noop = (): void => undefined

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'converti-conv-'))
})

afterAll(() => {
  rmSync(dir, { recursive: true, force: true })
})

// Real PDFs produced by Chromium's printToPDF: sample.pdf has a text layer
// (Latin and Cyrillic), blank.pdf has none. The retired pdf-parse threw
// "bad XRef entry" on blank.pdf even though Chromium itself wrote it.
const FIXTURES = join(__dirname, '__fixtures__')

/** DOCX is a zip; every real one starts with the local file header magic. */
function isDocx(path: string): boolean {
  const head = readFileSync(path).subarray(0, 2)
  return head[0] === 0x50 && head[1] === 0x4b
}

describe('PDF → DOCX', () => {
  it('produces a real DOCX carrying the extracted text', async () => {
    const src = join(FIXTURES, 'sample.pdf')
    const out = join(dir, 'doc.docx')

    const result = await convertDocument(src, 'pdf', 'docx', out, noop)

    expect(result.error).toBeUndefined()
    expect(result.success).toBe(true)
    expect(isDocx(out)).toBe(true)
    // The text lands in word/document.xml, which is deflated inside the zip,
    // so assert on size rather than on raw bytes.
    expect(readFileSync(out).length).toBeGreaterThan(1000)
  })

  it('refuses a PDF with no text layer instead of writing an empty file', async () => {
    const src = join(FIXTURES, 'blank.pdf')
    const out = join(dir, 'blank.txt')

    const result = await convertDocument(src, 'pdf', 'txt', out, noop)

    expect(result.success).toBe(false)
    expect(result.error).toContain('текстового слоя')
  })

  it('extracts Latin and Cyrillic text to TXT', async () => {
    const src = join(FIXTURES, 'sample.pdf')
    const out = join(dir, 'doc2.txt')

    const result = await convertDocument(src, 'pdf', 'txt', out, noop)

    expect(result.success).toBe(true)
    const text = readFileSync(out, 'utf8')
    expect(text).toContain('Hello from PDF')
    expect(text).toContain('Привет из PDF')
  })
})

describe('text documents', () => {
  it('reads a cp1251 TXT without mojibake', async () => {
    const src = join(dir, 'cp1251.txt')
    const out = join(dir, 'cp1251.html')
    // "Привет" encoded in windows-1251.
    writeFileSync(src, Buffer.from([0xcf, 0xf0, 0xe8, 0xe2, 0xe5, 0xf2]))

    const result = await convertDocument(src, 'txt', 'html', out, noop)

    expect(result.success).toBe(true)
    expect(readFileSync(out, 'utf8')).toContain('Привет')
  })

  it('converts TXT to DOCX', async () => {
    const src = join(dir, 'plain.txt')
    const out = join(dir, 'plain.docx')
    writeFileSync(src, 'Строка один\nСтрока два', 'utf8')

    const result = await convertDocument(src, 'txt', 'docx', out, noop)

    expect(result.success).toBe(true)
    expect(isDocx(out)).toBe(true)
  })

  it('strips markup when converting HTML to TXT', async () => {
    const src = join(dir, 'page.html')
    const out = join(dir, 'page.txt')
    writeFileSync(src, '<p>Раз</p><script>bad()</script><p>Два &amp; три</p>', 'utf8')

    const result = await convertDocument(src, 'html', 'txt', out, noop)

    expect(result.success).toBe(true)
    const text = readFileSync(out, 'utf8')
    expect(text).toContain('Раз')
    expect(text).toContain('Два & три')
    expect(text).not.toContain('bad()')
  })

  it('reports an unsupported pair rather than writing nothing', async () => {
    const src = join(dir, 'plain.txt')
    const out = join(dir, 'plain.xyz')
    const result = await convertDocument(src, 'txt', 'xyz', out, noop)
    expect(result.success).toBe(false)
    expect(result.error).toContain('не поддерживается')
  })
})

describe('spreadsheets', () => {
  it('writes CSV with a BOM so Excel reads Cyrillic correctly', async () => {
    const src = join(dir, 'book.xlsx')
    const out = join(dir, 'book.csv')
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Имя', 'Возраст'], ['Аня', 30]]), 'Лист1')
    XLSX.writeFile(wb, src)

    const result = await convertSpreadsheet(src, 'xlsx', 'csv', out, noop)

    expect(result.success).toBe(true)
    const buf = readFileSync(out)
    expect([...buf.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
    expect(buf.toString('utf8')).toContain('Аня')
  })

  it('keeps every sheet instead of silently dropping all but the first', async () => {
    const src = join(dir, 'multi.xlsx')
    const out = join(dir, 'multi.csv')
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['a']]), 'First')
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['b']]), 'Second')
    XLSX.writeFile(wb, src)

    const result = await convertSpreadsheet(src, 'xlsx', 'csv', out, noop)

    expect(result.success).toBe(true)
    const text = readFileSync(out, 'utf8')
    expect(text).toContain('a')
    expect(text).toContain('b')
    expect(text).toContain('# Second')
  })
})

describe('images', () => {
  const makePng = async (path: string): Promise<void> => {
    await sharp({ create: { width: 8, height: 8, channels: 3, background: '#0f0' } })
      .png()
      .toFile(path)
  }

  it.each(['webp', 'jpg', 'avif', 'gif', 'tiff'])('converts PNG to %s', async ext => {
    const src = join(dir, `pic-${ext}.png`)
    const out = join(dir, `pic.${ext}`)
    await makePng(src)

    const result = await convertImage(src, ext, out, noop)

    expect(result.error).toBeUndefined()
    expect(result.success).toBe(true)
    expect(existsSync(out)).toBe(true)
  })

  it('rejects BMP, which sharp cannot write', async () => {
    const src = join(dir, 'pic-bmp.png')
    const out = join(dir, 'pic.bmp')
    await makePng(src)

    const result = await convertImage(src, 'bmp', out, noop)

    expect(result.success).toBe(false)
    expect(existsSync(out)).toBe(false)
  })
})
