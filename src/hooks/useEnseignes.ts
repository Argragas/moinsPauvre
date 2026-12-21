import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { type BarcodeFormat, type Enseigne } from '../lib/types'

type Stats = Record<string, { nbCartes: number; nbCodes: number }>

async function fetchEnseignes(search: string) {
  let query = supabase.from('enseignes').select('*')
  if (search) query = query.ilike('nom', `%${search}%`)
  const { data } = await query.order('nom')
  const list = (data ?? []) as Enseigne[]
  const stats: Stats = {}
  if (list.length > 0) {
    const ids = list.map(e => e.id)
    const [{ data: cartes }, { data: codes }] = await Promise.all([
      supabase.from('cartes_cadeaux').select('enseigne_id').in('enseigne_id', ids).is('archived_at', null),
      supabase.from('codes_promo').select('enseigne_id').in('enseigne_id', ids).is('archived_at', null),
    ])
    ids.forEach(id => {
      stats[id] = {
        nbCartes: (cartes ?? []).filter(c => c.enseigne_id === id).length,
        nbCodes: (codes ?? []).filter(c => c.enseigne_id === id).length,
      }
    })
  }
  return { list, stats }
}

export function useEnseignes(search = '') {
  const [enseignes, setEnseignes] = useState<Enseigne[]>([])
  const [stats, setStats] = useState<Stats>({})
  const [loading, setLoading] = useState(true)

  const apply = useCallback(({ list, stats }: Awaited<ReturnType<typeof fetchEnseignes>>) => {
    setEnseignes(list)
    setStats(stats)
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true
    fetchEnseignes(search).then(r => { if (active) apply(r) })
    return () => { active = false }
  }, [search, apply])

  const load = useCallback(() => fetchEnseignes(search).then(apply), [search, apply])

  const addEnseigne = async (nom: string) => {
    const { data, error } = await supabase
      .from('enseignes')
      .insert({ nom })
      .select()
      .single()
    if (!error && data) setEnseignes(prev => [...prev, data as Enseigne].sort((a, b) => a.nom.localeCompare(b.nom)))
    return { data, error }
  }

  return { enseignes, stats, loading, addEnseigne, reload: load }
}

// Format du dernier code enregistré pour cette enseigne (carte ou code promo, archivés compris).
export function useEnseigneFormat(enseigneId: string | null) {
  const [format, setFormat] = useState<{ id: string; format: BarcodeFormat | null } | null>(null)

  useEffect(() => {
    if (!enseigneId) return
    let active = true
    const last = (table: 'cartes_cadeaux' | 'codes_promo') =>
      supabase.from(table).select('format_barcode, created_at').eq('enseigne_id', enseigneId)
        .order('created_at', { ascending: false }).limit(1).maybeSingle()
    Promise.all([last('cartes_cadeaux'), last('codes_promo')]).then(([{ data: c }, { data: p }]) => {
      const latest = [c, p].filter(Boolean).sort((a, b) => (b!.created_at ?? '').localeCompare(a!.created_at ?? ''))[0]
      if (active) setFormat({ id: enseigneId, format: (latest?.format_barcode as BarcodeFormat | undefined) ?? null })
    })
    return () => { active = false }
  }, [enseigneId])

  return enseigneId && format?.id === enseigneId ? format.format : null
}
