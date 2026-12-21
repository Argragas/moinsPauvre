export type BarcodeFormat =
  | 'EAN13' | 'EAN8' | 'UPCA' | 'CODE128' | 'CODE39' | 'CODE93' | 'ITF' | 'CODABAR'
  | 'QR' | 'AZTEC' | 'DATAMATRIX' | 'PDF417'
export type Visibility = 'personal' | 'family'
export type FamilleRole = 'owner' | 'member'
export type CashbackSource = 'manual' | 'igraal' | 'widilo' | 'joko' | 'uneo'
export type OffreKind = 'cashback' | 'giftcard'
export type TypeValeur = 'pct' | 'eur'

export interface Enseigne {
  id: string
  user_id: string
  nom: string
  logo_url: string | null
  cashback_pct: number | null
  cashback_source: CashbackSource | null
  cashback_source_id: string | null
  cashback_conditions: string | null
  cashback_updated_at: string | null
  created_at: string
}

export interface Offre {
  id: string
  enseigne_id: string
  source: CashbackSource
  kind: OffreKind
  remise_pct: number | null
  montants: number[] | null
  conditions: string | null
  scraped_at: string
}

export interface CarteCadeau {
  id: string
  enseigne_id: string
  user_id: string
  label: string | null
  code: string
  format_barcode: BarcodeFormat
  montant_initial: number
  montant_restant: number
  pin: string | null
  numero: string | null
  date_expiration: string | null
  fichier_nom: string | null
  visibility: Visibility
  famille_id: string | null
  archived_at: string | null
  archived_by: string | null
  created_at: string
}

export interface Utilisation {
  id: string
  carte_id: string
  user_id: string
  montant: number
  note: string | null
  date: string
  created_at: string
}

export interface CodePromo {
  id: string
  enseigne_id: string
  user_id: string
  code: string
  format_barcode: BarcodeFormat
  valeur: number | null
  type_valeur: TypeValeur | null
  label: string | null
  visibility: Visibility
  famille_id: string | null
  archived_at: string | null
  archived_by: string | null
  created_at: string
}

export interface Famille {
  id: string
  nom: string
  created_by: string
  invite_code: string
  created_at: string
}

export interface FamilleMembre {
  famille_id: string
  user_id: string
  role: FamilleRole
  display_name: string | null
  joined_at: string
}
