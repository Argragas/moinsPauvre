import type { BarcodeFormat, CashbackSource, TypeValeur, Visibility } from './types'

/* Display shapes and formatting helpers used by the screens.
   src/lib/display.ts maps database rows to these shapes. */

export interface EnseigneDisplay {
  id: string
  nom: string
  mark: string
  color: string
  fg: string
  logoUrl: string | null
  cashbackPct: number | null
  cashbackSource: CashbackSource | null
  cashbackConditions?: string | null
  cashbackUpdatedAt?: string | null
}

export interface OffreDisplay {
  id: string
  enseigneId: string
  source: CashbackSource
  remisePct: number
  montants: number[]
  conditions: string | null
}

export interface CarteCadeauDisplay {
  id: string
  enseigneId: string
  label: string
  code: string
  format: BarcodeFormat
  montantInitial: number
  montantRestant: number
  pin?: string | null
  numero?: string | null
  expiration?: string | null
  fichierNom?: string | null
  visibility: Visibility
}

export interface CodePromoDisplay {
  id: string
  enseigneId: string
  code: string
  format: BarcodeFormat
  valeur: number
  typeValeur: TypeValeur
  label: string
  visibility: Visibility
}

/* ----------------------------- Helpers ----------------------------- */

export const euro = (n: number) => {
  const s = n.toLocaleString('fr-FR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })
  return `${s} €`
}

export const fmtLabel: Record<BarcodeFormat, string> = {
  EAN13: 'EAN-13',
  EAN8: 'EAN-8',
  UPCA: 'UPC-A',
  CODE128: 'Code 128',
  CODE39: 'Code 39',
  CODE93: 'Code 93',
  ITF: 'ITF',
  CODABAR: 'Codabar',
  QR: 'QR Code',
  AZTEC: 'Aztec',
  DATAMATRIX: 'Data Matrix',
  PDF417: 'PDF417',
}

export const valeurTxt = (c: { typeValeur: TypeValeur; valeur: number }) =>
  c.typeValeur === 'pct' ? `−${c.valeur}%` : `−${euro(c.valeur)}`

export const sourceLabel: Record<CashbackSource, string> = {
  igraal: 'iGraal',
  widilo: 'Widilo',
  joko: 'Joko',
  uneo: 'Unéo',
  manual: 'Saisie manuelle',
}
