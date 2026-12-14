import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Famille, FamilleMembre } from '../lib/types'

async function fetchFamille() {
  const { data: famille } = await supabase.from('familles').select('*').maybeSingle()
  if (!famille) return { famille: null, membres: [], avatars: {} }
  const { data: membres } = await supabase
    .from('famille_membres')
    .select('*')
    .eq('famille_id', famille.id)
    .order('joined_at')
  const list = (membres ?? []) as FamilleMembre[]
  const { data: profils } = await supabase
    .from('profils')
    .select('user_id, avatar')
    .in('user_id', list.map(m => m.user_id))
  const avatars: Record<string, string | null> = {}
  for (const p of profils ?? []) avatars[p.user_id] = p.avatar
  return { famille: famille as Famille, membres: list, avatars }
}

export function useFamille() {
  const [famille, setFamille] = useState<Famille | null>(null)
  const [membres, setMembres] = useState<FamilleMembre[]>([])
  const [avatars, setAvatars] = useState<Record<string, string | null>>({})
  const [loading, setLoading] = useState(true)

  const apply = useCallback((r: Awaited<ReturnType<typeof fetchFamille>>) => {
    setFamille(r.famille)
    setMembres(r.membres)
    setAvatars(r.avatars)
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

  return { famille, membres, avatars, loading, creer, rejoindre, quitter }
}
