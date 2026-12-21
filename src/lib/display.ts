import type { CarteCadeau, CodePromo, Enseigne, Offre } from './types'
import type { CarteCadeauDisplay, CodePromoDisplay, EnseigneDisplay, OffreDisplay } from './ui'

const PALETTE: [string, string][] = [
  ['#1A1A1A', '#fff'], ['#0082C3', '#fff'], ['#E8C400', '#1A1A1A'], ['#0058A3', '#FFDB00'],
  ['#78BE20', '#0E3A12'], ['#5B8C2A', '#fff'], ['#E2007A', '#fff'], ['#FF8A4C', '#1A1A1A'],
  ['#7A4CFF', '#fff'], ['#00B5A5', '#06302C'],
]

function hash(s: string) {
  let h = 0
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0
  return Math.abs(h)
}

const AVATAR_COLORS = ['#3E7BFA', '#FF8A4C', '#34D49A', '#E2007A', '#7A4CFF', '#00B5A5']

export function memberAvatar(name: string) {
  return { initials: brandMark(name) + (name.trim().split(/\s+/).length > 1 ? '' : (name.trim()[1] ?? '').toUpperCase()), color: AVATAR_COLORS[hash(name) % AVATAR_COLORS.length] }
}

export function brandMark(nom: string) {
  const words = nom.trim().split(/\s+/).filter(Boolean)
  if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase()
  return (words[0]?.[0] ?? '?').toUpperCase()
}

const dateFr = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })

export function toEnseigneDisplay(e: Enseigne): EnseigneDisplay {
  const [color, fg] = PALETTE[hash(e.nom) % PALETTE.length]
  return {
    id: e.id,
    nom: e.nom,
    mark: brandMark(e.nom),
    color,
    fg,
    logoUrl: e.logo_url,
    cashbackPct: e.cashback_pct != null ? Number(e.cashback_pct) : null,
    cashbackSource: e.cashback_source,
    cashbackConditions: e.cashback_conditions,
    cashbackUpdatedAt: e.cashback_updated_at ? dateFr(e.cashback_updated_at) : null,
  }
}

export function toCarteDisplay(c: CarteCadeau): CarteCadeauDisplay {
  return {
    id: c.id,
    enseigneId: c.enseigne_id,
    label: c.label || 'Carte cadeau',
    code: c.code,
    format: c.format_barcode,
    montantInitial: Number(c.montant_initial),
    montantRestant: Number(c.montant_restant),
    pin: c.pin,
    numero: c.numero,
    expiration: c.date_expiration,
    fichierNom: c.fichier_nom,
    visibility: c.visibility,
  }
}

export function toCodeDisplay(c: CodePromo): CodePromoDisplay {
  return {
    id: c.id,
    enseigneId: c.enseigne_id,
    code: c.code,
    format: c.format_barcode,
    valeur: Number(c.valeur ?? 0),
    typeValeur: c.type_valeur ?? 'eur',
    label: c.label || 'Code promo',
    visibility: c.visibility,
  }
}

export function toOffreDisplay(o: Offre): OffreDisplay {
  return {
    id: o.id,
    enseigneId: o.enseigne_id,
    source: o.source,
    remisePct: Number(o.remise_pct ?? 0),
    montants: (o.montants ?? []).map(Number),
    conditions: o.conditions,
  }
}

export function displayName(email: string | undefined) {
  const base = (email ?? '').split('@')[0].split(/[._-]/)[0] || 'toi'
  return base.charAt(0).toUpperCase() + base.slice(1)
}
