import { describe, it, expect } from 'vitest'
import {
  FORMAT_REGISTRY,
  getCompatibleTargets,
  getFormatByExt,
  isSupportedConversion,
  needsLibreOffice,
  normalizeExt,
} from './formats'

describe('normalizeExt', () => {
  it('strips a leading dot and lowercases', () => {
    expect(normalizeExt('.PDF')).toBe('pdf')
    expect(normalizeExt('Docx')).toBe('docx')
  })
})

describe('getFormatByExt', () => {
  it('accepts both dotted and bare extensions', () => {
    expect(getFormatByExt('.jpg')?.category).toBe('image')
    expect(getFormatByExt('MP4')?.category).toBe('video')
  })

  it('does not know BMP, which sharp can neither read nor write', () => {
    expect(getFormatByExt('bmp')).toBeUndefined()
  })
})

describe('getCompatibleTargets', () => {
  it('never offers a format as its own target', () => {
    for (const fmt of FORMAT_REGISTRY) {
      const targets = getCompatibleTargets(fmt.ext).map(t => t.ext)
      expect(targets).not.toContain(fmt.ext)
    }
  })

  it('offers DOCX for a PDF source', () => {
    expect(getCompatibleTargets('pdf').map(t => t.ext)).toContain('docx')
  })

  it('lets video be reduced to audio', () => {
    expect(getCompatibleTargets('mp4').map(t => t.ext)).toContain('mp3')
  })

  it('does not let audio become video', () => {
    expect(getCompatibleTargets('mp3').map(t => t.ext)).not.toContain('mp4')
  })

  it('returns nothing for an unknown extension', () => {
    expect(getCompatibleTargets('xyz')).toEqual([])
  })
})

describe('the UI and the backend agree on every offered pair', () => {
  // This is the invariant that pdf→docx, →bmp and svg→avif all used to break:
  // the picker offered a conversion that no converter implemented.
  it('accepts every pair the picker can produce', () => {
    for (const fmt of FORMAT_REGISTRY) {
      for (const target of getCompatibleTargets(fmt.ext)) {
        expect(isSupportedConversion(fmt.ext, target.ext)).toBe(true)
      }
    }
  })

  it('rejects pairs the picker never offers', () => {
    expect(isSupportedConversion('mp3', 'mp4')).toBe(false)
    expect(isSupportedConversion('png', 'bmp')).toBe(false)
    expect(isSupportedConversion('pdf', 'xlsx')).toBe(false)
  })
})

describe('needsLibreOffice', () => {
  it('is required for ODF and RTF on either side', () => {
    expect(needsLibreOffice('docx', 'odt')).toBe(true)
    expect(needsLibreOffice('odt', 'docx')).toBe(true)
    expect(needsLibreOffice('txt', 'rtf')).toBe(true)
  })

  it('is not required for conversions handled in-process', () => {
    expect(needsLibreOffice('pdf', 'docx')).toBe(false)
    expect(needsLibreOffice('docx', 'pdf')).toBe(false)
    expect(needsLibreOffice('png', 'webp')).toBe(false)
    expect(needsLibreOffice('xlsx', 'csv')).toBe(false)
  })
})
