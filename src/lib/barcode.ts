import * as bwipjs from 'bwip-js/browser'
import type { BarcodeFormat } from './types'

export const BCID: Record<BarcodeFormat, string> = {
  EAN13: 'ean13',
  EAN8: 'ean8',
  UPCA: 'upca',
  CODE128: 'code128',
  CODE39: 'code39ext',
  CODE93: 'code93ext',
  ITF: 'interleaved2of5',
  CODABAR: 'rationalizedCodabar',
  QR: 'qrcode',
  AZTEC: 'azteccode',
  DATAMATRIX: 'datamatrix',
  PDF417: 'pdf417',
}

// Codes carrés (affichés sans hauteur imposée ni pleine largeur).
export const isSquare = (f: BarcodeFormat) => f === 'QR' || f === 'AZTEC' || f === 'DATAMATRIX'
// Codes dont bwip-js calcule lui-même la hauteur.
export const is2d = (f: BarcodeFormat) => isSquare(f) || f === 'PDF417'

export function isValidBarcode(code: string, format: BarcodeFormat) {
  try {
    bwipjs.toCanvas(document.createElement('canvas'), { bcid: BCID[format], text: code })
    return true
  } catch {
    return false
  }
}
