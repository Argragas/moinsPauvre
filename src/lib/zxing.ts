import type { BarcodeFormat } from './types'

/* Lecteur de codes-barres chargé à la demande, depuis l'app elle-même : rien n'est envoyé. */

export const ZX_FORMATS: Record<string, BarcodeFormat> = {
  Code128: 'CODE128',
  EAN13: 'EAN13',
  QRCode: 'QR',
  MicroQRCode: 'QR',
  Aztec: 'AZTEC',
}

export const ZX_READ = ['Code128', 'EAN13', 'QRCode', 'MicroQRCode', 'Aztec'] as const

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
