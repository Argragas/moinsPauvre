import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { CarteCadeau, CodePromo, Enseigne } from '../lib/types'

type WithEnseigne<T> = T & { enseignes: Enseigne | null }

export function useShared(familleId: string | null) {
  const [cartes, setCartes] = useState<WithEnseigne<CarteCadeau>[]>([])
  const [codes, setCodes] = useState<WithEnseigne<CodePromo>[]>([])

  useEffect(() => {
    if (!familleId) return
    let active = true
    Promise.all([
      supabase.from('cartes_cadeaux').select('*, enseignes(*)').eq('famille_id', familleId).eq('visibility', 'family').is('archived_at', null),
      supabase.from('codes_promo').select('*, enseignes(*)').eq('famille_id', familleId).eq('visibility', 'family').is('archived_at', null),
    ]).then(([c, p]) => {
      if (!active) return
      setCartes((c.data ?? []) as WithEnseigne<CarteCadeau>[])
      setCodes((p.data ?? []) as WithEnseigne<CodePromo>[])
    })
    return () => { active = false }
  }, [familleId])

  return { cartes, codes }
}
