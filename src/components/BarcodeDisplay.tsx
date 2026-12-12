import { useMemo } from 'react'
import bwipjs from 'bwip-js/browser'
import { type BarcodeFormat } from '../lib/types'

const FORMAT_MAP: Record<BarcodeFormat, string> = {
  EAN13: 'ean13',
  CODE128: 'code128',
  QR: 'qrcode',
  AZTEC: 'azteccode',
}

interface Props {
  code: string
  format: BarcodeFormat
  className?: string
}

function renderBarcode(code: string, format: BarcodeFormat): string | null {
  try {
    const canvas = document.createElement('canvas')
    bwipjs.toCanvas(canvas, {
      bcid: FORMAT_MAP[format],
      text: code,
      scale: 3,
      height: 15,
      includetext: false,
    })
    return canvas.toDataURL('image/png')
  } catch {
    return null
  }
}

export function BarcodeDisplay({ code, format, className = '' }: Props) {
  const src = useMemo(() => renderBarcode(code, format), [code, format])

  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      {src
        ? <img src={src} alt={`Code-barre ${code}`} className="max-w-full [image-rendering:pixelated]" />
        : <p className="text-sm text-red-500">Code invalide pour le format {format}</p>}
      <p className="font-mono text-sm text-slate-600">{code}</p>
    </div>
  )
}
