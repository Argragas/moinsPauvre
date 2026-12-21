import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { type CarteCadeau, type BarcodeFormat, type Visibility } from '../lib/types'

async function fetchCartes(enseigneId: string) {
  if (!enseigneId) return []
  const { data } = await supabase
    .from('cartes_cadeaux')
    .select('*')
    .eq('enseigne_id', enseigneId)
    .is('archived_at', null)
    .order('created_at', { ascending: false })
  return (data ?? []) as CarteCadeau[]
}

export function useCartes(enseigneId: string) {
  const [cartes, setCartes] = useState<CarteCadeau[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    fetchCartes(enseigneId).then(d => {
      if (!active) return
      setCartes(d)
      setLoading(false)
    })
    return () => { active = false }
  }, [enseigneId])

  const load = useCallback(() => fetchCartes(enseigneId).then(setCartes), [enseigneId])

  const addCarte = async (params: {
    label: string
    code: string
    format_barcode: BarcodeFormat
    montant_initial: number
    pin?: string | null
    numero?: string | null
    date_expiration?: string | null
    visibility: Visibility
    famille_id?: string | null
    enseigne_id?: string
  }) => {
    const { data, error } = await supabase
      .from('cartes_cadeaux')
      .insert({ enseigne_id: enseigneId, ...params, montant_restant: params.montant_initial })
      .select()
      .single()
    if (!error && data) setCartes(prev => [data as CarteCadeau, ...prev])
    return { data, error }
  }

  const archiver = async (id: string, userId: string) => {
    const { error } = await supabase
      .from('cartes_cadeaux')
      .update({ archived_at: new Date().toISOString(), archived_by: userId })
      .eq('id', id)
    if (!error) setCartes(prev => prev.filter(c => c.id !== id))
    return { error }
  }

  return { cartes, loading, addCarte, archiver, reload: load }
}

const FICHIERS = 'cartes-fichiers'
const fichierPath = (carteId: string) => `${carteId}/original.pdf`

export async function joindreFichier(carteId: string, file: File) {
  const { error } = await supabase.storage.from(FICHIERS).upload(fichierPath(carteId), file, { contentType: 'application/pdf' })
  if (error) return { error }
  return supabase.from('cartes_cadeaux').update({ fichier_nom: file.name }).eq('id', carteId)
}

export async function lienFichier(carteId: string, nom: string) {
  return supabase.storage.from(FICHIERS).createSignedUrl(fichierPath(carteId), 60, { download: nom })
}
