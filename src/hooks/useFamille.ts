import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Famille, FamilleMembre } from '../lib/types'

async function fetchFamille() {
  const { data: famille } = await supabase.from('familles').select('*').maybeSingle()
  if (!famille) return { famille: null, membres: [] }
  const { data: membres } = await supabase
    .from('famille_membres')
    .select('*')
    .eq('famille_id', famille.id)
    .order('joined_at')
  return { famille: famille as Famille, membres: (membres ?? []) as FamilleMembre[] }
}

export function useFamille() {
  const [famille, setFamille] = useState<Famille | null>(null)
  const [membres, setMembres] = useState<FamilleMembre[]>([])
  const [loading, setLoading] = useState(true)

  const apply = useCallback((r: Awaited<ReturnType<typeof fetchFamille>>) => {
    setFamille(r.famille)
    setMembres(r.membres)
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true
    fetchFamille().then(r => { if (active) apply(r) })
    return () => { active = false }
  }, [apply])

  const reload = () => fetchFamille().then(apply)

  const creer = async (nom: string, displayName: string) => {
    const { error } = await supabase.rpc('create_famille', { p_nom: nom, p_display_name: displayName })
    if (!error) await reload()
    return { error }
  }

  const rejoindre = async (code: string, displayName: string) => {
    const { error } = await supabase.rpc('join_famille', { p_code: code, p_display_name: displayName })
    if (!error) await reload()
    return { error }
  }

  const quitter = async (userId: string) => {
    const { error } = await supabase.from('famille_membres').delete().eq('user_id', userId)
    if (!error) await reload()
    return { error }
  }

  return { famille, membres, loading, creer, rejoindre, quitter }
}
