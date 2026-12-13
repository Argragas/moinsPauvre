export const normalize = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '')

export function searchByNom<T extends { nom: string }>(list: T[], q: string, limit = 8): T[] {
  const n = normalize(q)
  if (!n) return []
  const scored: { item: T; score: number }[] = []
  for (const item of list) {
    const nom = normalize(item.nom)
    const words = item.nom.split(/[\s\-'’&.]+/).map(normalize)
    let score = -1
    if (nom === n) score = 0
    else if (nom.startsWith(n)) score = 1
    else if (words.some(w => w.startsWith(n))) score = 2
    else if (nom.includes(n)) score = 3
    if (score >= 0) scored.push({ item, score })
  }
  scored.sort((a, b) => a.score - b.score || a.item.nom.localeCompare(b.item.nom))
  return scored.slice(0, limit).map(s => s.item)
}

const RECENT_KEY = 'moinspauvre:enseignes-recentes'

export function rememberEnseigne(id: string) {
  try {
    const prev: string[] = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]')
    localStorage.setItem(RECENT_KEY, JSON.stringify([id, ...prev.filter(x => x !== id)].slice(0, 10)))
  } catch { /* stockage indisponible */ }
}

export function recentEnseigneIds(): string[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]') } catch { return [] }
}
