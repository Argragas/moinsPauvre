import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { CarteCadeau, CodePromo, Enseigne } from '../lib/types'

type WithEnseigne<T> = T & { enseignes: Enseigne | null }

export function useWallet() {
  const [cartes, setCartes] = useState<WithEnseigne<CarteCadeau>[]>([])
  const [codes, setCodes] = useState<WithEnseigne<CodePromo>[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([
      supabase.from('cartes_cadeaux').select('*, enseignes(*)').is('archived_at', null).order('created_at', { ascending: false }),
      supabase.from('codes_promo').select('*, enseignes(*)').is('archived_at', null).order('created_at', { ascending: false }),
    ]).then(([c, p]) => {
      if (!active) return
      setCartes((c.data ?? []) as WithEnseigne<CarteCadeau>[])
      setCodes((p.data ?? []) as WithEnseigne<CodePromo>[])
      setLoading(false)
    })
    return () => { active = false }
  }, [])

  return { cartes, codes, loading }
}
