import { readFile, writeFile } from 'fs/promises'
import { BrowserWindow } from 'electron'
import mammoth from 'mammoth'
import pdfParse from 'pdf-parse'
import type { ConversionResult } from '../../renderer/src/types'

async function htmlToPdf(html: string, outputPath: string): Promise<void> {
  const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true } })
  const fullHtml = `<!DOCTYPE html><html><head><meta charset="utf-8">
    <style>body{font-family:serif;margin:2cm;line-height:1.5}</style>
    </head><body>${html}</body></html>`
  await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(fullHtml)}`)
  const pdfBuffer = await win.webContents.printToPDF({ printBackground: true })
  win.destroy()
  await writeFile(outputPath, pdfBuffer)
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
      const { value: html } = await mammoth.convertToHtml({ path: sourcePath })
      onProgress(50)
      if (tgt === 'html') { await writeFile(outputPath, html, 'utf8'); onProgress(100); return { success: true, outputPath } }
      if (tgt === 'txt') { const { value: txt } = await mammoth.extractRawText({ path: sourcePath }); await writeFile(outputPath, txt, 'utf8'); onProgress(100); return { success: true, outputPath } }
      if (tgt === 'pdf') { await htmlToPdf(html, outputPath); onProgress(100); return { success: true, outputPath } }
    }

    if (src === 'pdf') {
      const buf = await readFile(sourcePath)
      const data = await pdfParse(buf)
      onProgress(50)
      if (tgt === 'txt') { await writeFile(outputPath, data.text, 'utf8'); onProgress(100); return { success: true, outputPath } }
      if (tgt === 'html') {
        const html = `<pre style="white-space:pre-wrap">${data.text.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</pre>`
        await writeFile(outputPath, html, 'utf8')
        onProgress(100)
        return { success: true, outputPath }
      }
    }

    if (src === 'txt' || src === 'html') {
      const content = await readFile(sourcePath, 'utf8')
      onProgress(30)
      if (src === 'txt' && tgt === 'html') {
        const html = content.split('\n').map(l => `<p>${l}</p>`).join('\n')
        await writeFile(outputPath, html, 'utf8')
        onProgress(100)
        return { success: true, outputPath }
      }
      if (src === 'html' && tgt === 'txt') {
        const txt = content.replace(/<[^>]+>/g, '').replace(/&lt;/g,'<').replace(/&amp;/g,'&')
        await writeFile(outputPath, txt, 'utf8')
        onProgress(100)
        return { success: true, outputPath }
      }
      if (tgt === 'pdf') {
        const html = src === 'txt'
          ? content.split('\n').map(l => `<p>${l}</p>`).join('\n')
          : content
        await htmlToPdf(html, outputPath)
        onProgress(100)
        return { success: true, outputPath }
      }
    }

    return { success: false, error: `Unsupported document conversion: ${src} → ${tgt}` }
  } catch (err) {
    return { success: false, error: String(err) }
  }
}
