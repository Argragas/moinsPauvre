import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { type Enseigne } from '../lib/types'

type Stats = Record<string, { nbCartes: number; nbCodes: number }>

function logoUrl(nom: string) {
  const domain = nom.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '') + '.com'
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`
}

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
      .insert({ nom, logo_url: logoUrl(nom) })
      .select()
      .single()
    if (!error && data) setEnseignes(prev => [...prev, data as Enseigne].sort((a, b) => a.nom.localeCompare(b.nom)))
    return { data, error }
  }

  return { enseignes, stats, loading, addEnseigne, reload: load }
}
