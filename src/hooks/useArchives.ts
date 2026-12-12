import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { CarteCadeau, CodePromo, Enseigne } from '../lib/types'

export interface ArchivedRow {
  kind: 'carte' | 'code'
  row: (CarteCadeau | CodePromo) & { enseignes: Enseigne | null }
}

export function useArchives() {
  const [items, setItems] = useState<ArchivedRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([
      supabase.from('cartes_cadeaux').select('*, enseignes(*)').not('archived_at', 'is', null),
      supabase.from('codes_promo').select('*, enseignes(*)').not('archived_at', 'is', null),
    ]).then(([c, p]) => {
      if (!active) return
      const all: ArchivedRow[] = [
        ...(c.data ?? []).map(row => ({ kind: 'carte' as const, row })),
        ...(p.data ?? []).map(row => ({ kind: 'code' as const, row })),
      ]
      all.sort((a, b) => (b.row.archived_at ?? '').localeCompare(a.row.archived_at ?? ''))
      setItems(all)
      setLoading(false)
    })
    return () => { active = false }
  }, [])

  const restore = async (item: ArchivedRow) => {
    const table = item.kind === 'carte' ? 'cartes_cadeaux' : 'codes_promo'
    const { error } = await supabase.from(table).update({ archived_at: null, archived_by: null }).eq('id', item.row.id)
    if (!error) setItems(x => x.filter(i => i.row.id !== item.row.id))
    return { error }
  }

  return { items, loading, restore }
}
