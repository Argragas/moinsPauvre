import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { type CodePromo, type BarcodeFormat, type Visibility, type TypeValeur } from '../lib/types'

async function fetchCodes(enseigneId: string) {
  if (!enseigneId) return []
  const { data } = await supabase
    .from('codes_promo')
    .select('*')
    .eq('enseigne_id', enseigneId)
    .is('archived_at', null)
    .order('created_at', { ascending: false })
  return (data ?? []) as CodePromo[]
}

export function useCodes(enseigneId: string) {
  const [codes, setCodes] = useState<CodePromo[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    fetchCodes(enseigneId).then(d => {
      if (!active) return
      setCodes(d)
      setLoading(false)
    })
    return () => { active = false }
  }, [enseigneId])

  const load = useCallback(() => fetchCodes(enseigneId).then(setCodes), [enseigneId])

  const addCode = async (params: {
    code: string
    format_barcode: BarcodeFormat
    valeur?: number | null
    type_valeur?: TypeValeur | null
    label?: string | null
    visibility: Visibility
    famille_id?: string | null
    enseigne_id?: string
  }) => {
    const { data, error } = await supabase
      .from('codes_promo')
      .insert({ enseigne_id: enseigneId, ...params })
      .select()
      .single()
    if (!error && data) setCodes(prev => [data as CodePromo, ...prev])
    return { data, error }
  }

  const archiver = async (id: string, userId: string) => {
    const { error } = await supabase
      .from('codes_promo')
      .update({ archived_at: new Date().toISOString(), archived_by: userId })
      .eq('id', id)
    if (!error) setCodes(prev => prev.filter(c => c.id !== id))
    return { error }
  }

  return { codes, loading, addCode, archiver, reload: load }
}
