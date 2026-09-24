import { writeFile, unlink } from 'fs/promises'
import { join } from 'path'
import { tmpdir } from 'os'
import { randomUUID } from 'crypto'
import { BrowserWindow, session } from 'electron'

const DEFAULT_STYLE = 'body{font-family:serif;margin:2cm;line-height:1.5}'

/**
 * Renders HTML to PDF in an offscreen window.
 *
 * The HTML is written to a temp file and loaded with loadFile instead of being
 * stuffed into a data: URL — a DOCX with embedded images easily produces several
 * megabytes of base64 HTML, which exceeds Chromium's URL length limit and made
 * loadURL fail on exactly those documents.
 *
 * The window runs sandboxed with scripting disabled and every non-file request
 * blocked, so a hand-crafted HTML input cannot phone home during conversion.
 */
export async function htmlToPdf(html: string, outputPath: string, style = DEFAULT_STYLE): Promise<void> {
  const tmpHtml = join(tmpdir(), `converti-${randomUUID()}.html`)
  const fullHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${style}</style></head><body>${html}</body></html>`
  await writeFile(tmpHtml, fullHtml, 'utf8')

  const partition = `converti-pdf-${randomUUID()}`
  const isolated = session.fromPartition(partition)
  isolated.webRequest.onBeforeRequest((details, callback) => {
    callback({ cancel: !details.url.startsWith('file://') && !details.url.startsWith('data:') })
  })

  const win = new BrowserWindow({
    show: false,
    webPreferences: {
      offscreen: true,
      sandbox: true,
      javascript: false,
      webSecurity: true,
      session: isolated,
    },
  })

  try {
    await win.loadFile(tmpHtml)
    const pdfBuffer = await win.webContents.printToPDF({ printBackground: true })
    await writeFile(outputPath, pdfBuffer)
  } finally {
    if (!win.isDestroyed()) win.destroy()
    await unlink(tmpHtml).catch(() => undefined)
  }
}
