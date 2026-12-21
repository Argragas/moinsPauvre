import type { BarcodeFormat } from './types'

/* Lecteur de codes-barres chargé à la demande, depuis l'app elle-même : rien n'est envoyé. */

export const ZX_FORMATS: Record<string, BarcodeFormat> = {
  Code128: 'CODE128',
  EAN13: 'EAN13',
  EAN8: 'EAN8',
  UPCA: 'UPCA',
  Code39: 'CODE39',
  Code39Std: 'CODE39',
  Code39Ext: 'CODE39',
  Code93: 'CODE93',
  ITF: 'ITF',
  ITF14: 'ITF',
  Codabar: 'CODABAR',
  QRCode: 'QR',
  QRCodeModel2: 'QR',
  MicroQRCode: 'QR',
  Aztec: 'AZTEC',
  AztecCode: 'AZTEC',
  DataMatrix: 'DATAMATRIX',
  PDF417: 'PDF417',
  CompactPDF417: 'PDF417',
}

export const ZX_READ = ['Code128', 'EAN13', 'EAN8', 'UPCA', 'Code39', 'Code93', 'ITF', 'Codabar', 'QRCode', 'MicroQRCode', 'Aztec', 'DataMatrix', 'PDF417'] as const

let zxingReady: Promise<typeof import('zxing-wasm/reader')> | null = null
export function loadZxing() {
  zxingReady ??= Promise.all([
    import('zxing-wasm/reader'),
    import('zxing-wasm/reader/zxing_reader.wasm?url'),
  ]).then(([zx, wasm]) => {
    zx.prepareZXingModule({
      overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasm.default : prefix + path) },
    })
    return zx
  })
  return zxingReady
}
