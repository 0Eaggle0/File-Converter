import { readFile, writeFile } from 'fs/promises'
import mammoth from 'mammoth'
import { extractText, getDocumentProxy } from 'unpdf'
import { Document, Packer, Paragraph, TextRun } from 'docx'
import { htmlToPdf } from '../utils/html-to-pdf'
import { readTextFile, encodeText } from '../utils/text-encoding'
import type { ConversionResult } from '../../shared/types'

const EMPTY_PDF_ERROR =
  'В PDF нет текстового слоя (вероятно, это скан). Извлекать нечего — нужен OCR.'

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function htmlToPlainText(html: string): string {
  return html
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&amp;/gi, '&')
}

function textToHtml(text: string): string {
  return text
    .split(/\r?\n/)
    .map(line => (line.trim() ? `<p>${escapeHtml(line)}</p>` : '<p>&nbsp;</p>'))
    .join('\n')
}

/**
 * Builds a DOCX from plain text. Layout, images and styling of the source are
 * not preserved — text only. Reproducing a PDF's visual layout in DOCX is a job
 * for a dedicated commercial engine, not for this app.
 */
async function textToDocx(text: string, outputPath: string): Promise<void> {
  const paragraphs = text.split(/\r?\n/).map(
    line => new Paragraph({ children: [new TextRun(line)] }),
  )
  const doc = new Document({ sections: [{ children: paragraphs }] })
  await writeFile(outputPath, await Packer.toBuffer(doc))
}

export async function convertDocument(
  sourcePath: string,
  sourceExt: string,
  targetExt: string,
  outputPath: string,
  onProgress: (pct: number) => void,
): Promise<ConversionResult> {
  onProgress(10)
  try {
    const src = sourceExt.toLowerCase()
    const tgt = targetExt.toLowerCase()

    if (src === 'docx') {
      if (tgt === 'txt') {
        const { value: txt } = await mammoth.extractRawText({ path: sourcePath })
        onProgress(70)
        await writeFile(outputPath, encodeText(txt))
        onProgress(100)
        return { success: true, outputPath }
      }
      const { value: html } = await mammoth.convertToHtml({ path: sourcePath })
      onProgress(50)
      if (tgt === 'html') {
        await writeFile(outputPath, encodeText(html))
        onProgress(100)
        return { success: true, outputPath }
      }
      if (tgt === 'pdf') {
        await htmlToPdf(html, outputPath)
        onProgress(100)
        return { success: true, outputPath }
      }
    }

    if (src === 'pdf') {
      // unpdf ships a current pdf.js. The previous pdf-parse bundles a 2018
      // build that throws "bad XRef entry" on perfectly valid PDFs — including
      // the ones this very app produces.
      const buf = await readFile(sourcePath)
      const pdf = await getDocumentProxy(new Uint8Array(buf))
      const { text } = await extractText(pdf, { mergePages: true })
      onProgress(50)
      if (!text.trim()) return { success: false, error: EMPTY_PDF_ERROR }

      if (tgt === 'txt') {
        await writeFile(outputPath, encodeText(text))
        onProgress(100)
        return { success: true, outputPath }
      }
      if (tgt === 'html') {
        await writeFile(outputPath, encodeText(`<pre style="white-space:pre-wrap">${escapeHtml(text)}</pre>`))
        onProgress(100)
        return { success: true, outputPath }
      }
      if (tgt === 'docx') {
        await textToDocx(text, outputPath)
        onProgress(100)
        return { success: true, outputPath }
      }
    }

    if (src === 'txt' || src === 'html') {
      const content = await readTextFile(sourcePath)
      onProgress(30)
      const asHtml = src === 'txt' ? textToHtml(content) : content
      const asText = src === 'txt' ? content : htmlToPlainText(content)

      if (tgt === 'html') {
        await writeFile(outputPath, encodeText(asHtml))
        onProgress(100)
        return { success: true, outputPath }
      }
      if (tgt === 'txt') {
        await writeFile(outputPath, encodeText(asText))
        onProgress(100)
        return { success: true, outputPath }
      }
      if (tgt === 'pdf') {
        await htmlToPdf(asHtml, outputPath)
        onProgress(100)
        return { success: true, outputPath }
      }
      if (tgt === 'docx') {
        await textToDocx(asText, outputPath)
        onProgress(100)
        return { success: true, outputPath }
      }
    }

    return { success: false, error: `Конвертация ${src} → ${tgt} не поддерживается` }
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : String(err) }
  }
}
