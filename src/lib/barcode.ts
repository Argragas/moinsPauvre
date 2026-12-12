import * as bwipjs from 'bwip-js/browser'
import type { BarcodeFormat } from './types'

export const BCID: Record<BarcodeFormat, string> = {
  EAN13: 'ean13',
  CODE128: 'code128',
  QR: 'qrcode',
  AZTEC: 'azteccode',
}

export function isValidBarcode(code: string, format: BarcodeFormat) {
  try {
    bwipjs.toCanvas(document.createElement('canvas'), { bcid: BCID[format], text: code })
    return true
  } catch {
    return false
  }
}
