import { buildCard, dropOverwritten, parseCardText, toLines, type DecodedBarcode, type ImportedCard, type TextItem } from './giftcardParse'
import { loadZxing, ZX_FORMATS, ZX_READ } from './zxing'

/* Tout se passe dans le navigateur : le PDF et les codes ne sont envoyés nulle part.
   pdf.js et le lecteur de codes-barres sont chargés à la demande, depuis l'app elle-même. */

async function loadPdfjs() {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ])
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  return pdfjs
}

export async function importGiftcardPdf(file: File, enseignes: string[]): Promise<ImportedCard[]> {
  const [pdfjs, zx] = await Promise.all([loadPdfjs(), loadZxing()])
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) })
  const cards: ImportedCard[] = []
  try {
    const doc = await task.promise
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p)
      const { height } = page.getViewport({ scale: 1 })
      const content = await page.getTextContent()
      const items: TextItem[] = []
      for (const it of content.items) {
        if (!('str' in it)) continue
        const [, , , , tx, ty] = it.transform as number[]
        items.push({ str: it.str, x: tx, y: height - ty - it.height, w: it.width, h: it.height })
      }
      const parsed = parseCardText(toLines(dropOverwritten(items)), enseignes)

      const viewport = page.getViewport({ scale: 2.5 })
      const canvas = document.createElement('canvas')
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!
      await page.render({ canvas, canvasContext: ctx, viewport }).promise
      const results = await zx.readBarcodes(ctx.getImageData(0, 0, canvas.width, canvas.height), {
        formats: [...ZX_READ],
        tryHarder: true,
        maxNumberOfSymbols: 4,
      })
      const barcodes: DecodedBarcode[] = results
        .filter(r => r.isValid && r.text && ZX_FORMATS[r.format])
        .map(r => ({ text: r.text, format: ZX_FORMATS[r.format] }))

      const card = buildCard(parsed, barcodes)
      if (card) cards.push(card)
      page.cleanup()
    }
  } finally {
    await task.destroy()
  }
  return cards
}
