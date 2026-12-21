import type { BarcodeFormat } from './types'

/* Lecture des PDF de cartes cadeaux : partie pure, sans pdf.js, pour être testable. */

export interface TextItem {
  str: string
  x: number
  y: number
  w: number
  h: number
}

export interface DecodedBarcode {
  text: string
  format: BarcodeFormat
}

export interface ParsedCard {
  enseigneNom: string | null
  montant: number | null
  numero: string | null
  pin: string | null
  expiration: string | null
}

export interface ImportedCard extends ParsedCard {
  code: string
  // null : aucun code-barres lu, le format reste à deviner (celui de l'enseigne).
  format: BarcodeFormat | null
}

// Certains PDF (Leclerc) gardent l'ancienne valeur sous un cache blanc et réécrivent
// la nouvelle par-dessus : la partie d'un texte recouverte par un texte dessiné après lui
// est retirée (en supposant des caractères de largeur égale).
export function dropOverwritten(items: TextItem[]): TextItem[] {
  return items.map((it, i) => {
    let str = it.str
    for (const later of items.slice(i + 1)) {
      if (!later.str.trim() || !str) continue
      const iy = Math.min(it.y + it.h, later.y + later.h) - Math.max(it.y, later.y)
      if (iy < 0.5 * Math.min(it.h, later.h)) continue
      const x0 = Math.max(it.x, later.x)
      const x1 = Math.min(it.x + it.w, later.x + later.w)
      if (x1 - x0 <= 0) continue
      const cw = it.w / it.str.length
      const from = Math.max(0, Math.round((x0 - it.x) / cw))
      const to = Math.min(it.str.length, Math.round((x1 - it.x) / cw))
      if (to <= from) continue
      str = str.slice(0, from) + ' '.repeat(to - from) + str.slice(to)
    }
    return { ...it, str }
  }).filter(it => it.str.trim())
}

// Regroupe les morceaux de texte en lignes, de haut en bas puis de gauche à droite (y vers le bas).
export function toLines(items: TextItem[]): string[] {
  const sorted = items.filter(i => i.str.trim()).sort((a, b) => (a.y + a.h) - (b.y + b.h) || a.x - b.x)
  const lines: TextItem[][] = []
  for (const it of sorted) {
    const base = it.y + it.h
    const line = lines.find(l => Math.abs((l[0].y + l[0].h) - base) < 0.5 * Math.min(l[0].h, it.h))
    if (line) line.push(it)
    else lines.push([it])
  }
  return lines.map(l => l.sort((a, b) => a.x - b.x).map(i => i.str.trim()).join(' '))
}

const words = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

const KNOWN = ['Auchan', 'Carrefour', 'Decathlon', 'E.Leclerc', 'Ikea', 'Fnac', 'Darty', 'Cultura', 'Intermarché', 'Monoprix', 'Leroy Merlin', 'Boulanger', 'Sephora', 'Zara', 'Kiabi', 'Primark']

// Enseigne la plus citée dans le texte ; à égalité, la plus précise (nom le plus long).
export function detectEnseigne(text: string, candidates: string[]): string | null {
  const hay = ` ${words(text)} `
  let best: { nom: string; count: number } | null = null
  for (const nom of [...candidates, ...KNOWN]) {
    const needle = words(nom)
    if (!needle) continue
    const count = hay.split(` ${needle} `).length - 1
    if (count === 0) continue
    if (!best || count > best.count || (count === best.count && needle.length > words(best.nom).length)) best = { nom, count }
  }
  if (best) return best.nom
  const m = text.match(/e-?carte cadeaux? ([A-Z][\w.&'-]+)/i)
  return m ? m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase() : null
}

const parseNum = (s: string) => parseFloat(s.replace(/\s/g, '').replace(',', '.'))

export function parseCardText(lines: string[], enseignes: string[] = []): ParsedCard {
  const text = lines.join('\n')

  const montantMatch = text.match(/(?<![\d.,])(\d{1,4}(?:[.,]\d{1,2})?)\s?(?:€|EUR\b)/)
  const montant = montantMatch ? parseNum(montantMatch[1]) : null

  const numMatch =
    text.match(/(?:votre code|n[°º] de carte|num[ée]ro de carte|card number)\s*:?\s*(\d[\d ]{6,}\d)/i) ??
    text.match(/\bn[°º]\s*:?\s*(\d{8,})/i) ??
    // Primark : le numéro est imprimé seul sous le code-barres, sans libellé.
    text.match(/^(\d[\d ]{10,}\d)$/m)
  const numero = numMatch ? numMatch[1].replace(/\s/g, '') : null

  const pinMatch = text.match(/(?:code pin|\bpin|code de s[ée]curit[ée](?: internet)?|security code|code secret)\s*:?\s*(\d{3,8})\b/i)
  const pin = pinMatch ? pinMatch[1] : null

  // La date de fin de validité est la plus tardive du document (après la date d'achat).
  let expiration: string | null = null
  for (const m of text.matchAll(/\b(\d{2})[/.-](\d{2})[/.-](\d{4})\b/g)) {
    const iso = `${m[3]}-${m[2]}-${m[1]}`
    if (+m[2] >= 1 && +m[2] <= 12 && +m[1] >= 1 && +m[1] <= 31 && (!expiration || iso > expiration)) expiration = iso
  }

  return { enseigneNom: detectEnseigne(text, enseignes), montant, numero, pin, expiration }
}

// Le code enregistré est celui du code-barres (c'est lui qu'on scanne en caisse) ;
// le numéro imprimé n'est gardé à part que s'il est différent.
export function buildCard(parsed: ParsedCard, barcodes: DecodedBarcode[]): ImportedCard | null {
  const n = parsed.numero
  const bc = (n ? barcodes.find(b => b.text.includes(n)) : null) ?? (barcodes.length === 1 ? barcodes[0] : null)
  if (bc) return { ...parsed, code: bc.text, format: bc.format, numero: n && n !== bc.text ? n : null }
  if (n) return { ...parsed, code: n, format: null, numero: null }
  return null
}
