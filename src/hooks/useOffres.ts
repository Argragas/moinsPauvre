import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { type Offre } from '../lib/types'

// Offre courante = ligne la plus récente par (source, kind)
function latestPerSource(rows: Offre[]) {
  const seen = new Set<string>()
  return rows.filter(o => {
    const key = `${o.source}:${o.kind}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export function useGiftcardOffres(enseigneId: string) {
  const [offres, setOffres] = useState<Offre[]>([])

  useEffect(() => {
    let active = true
    supabase
      .from('offres')
      .select('*')
      .eq('enseigne_id', enseigneId)
      .eq('kind', 'giftcard')
      .order('scraped_at', { ascending: false })
      .then(({ data }) => { if (active) setOffres(latestPerSource((data ?? []) as Offre[])) })
    return () => { active = false }
  }, [enseigneId])

  return offres
}
