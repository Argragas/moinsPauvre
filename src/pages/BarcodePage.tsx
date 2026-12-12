import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { BarcodeDisplay } from '../components/BarcodeDisplay'
import { type CarteCadeau, type CodePromo } from '../lib/types'

type ItemType = 'carte' | 'code'

export function BarcodePage() {
  const { type, id } = useParams<{ type: ItemType; id: string }>()
  const navigate = useNavigate()
  const [item, setItem] = useState<CarteCadeau | CodePromo | null>(null)

  useEffect(() => {
    const table = type === 'carte' ? 'cartes_cadeaux' : 'codes_promo'
    supabase.from(table).select('*').eq('id', id).single().then(({ data }) => setItem(data))
  }, [type, id])

  // Garde l'écran allumé pendant le scan en caisse
  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    navigator.wakeLock?.request('screen').then(l => { lock = l }).catch(() => {})
    return () => { lock?.release() }
  }, [])

  if (!item) return <div className="min-h-screen bg-white flex items-center justify-center text-slate-400">Chargement...</div>

  const label = type === 'carte' ? (item as CarteCadeau).label || 'Carte cadeau' : item.code

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8 gap-6">
      <p className="text-slate-600 font-semibold text-lg">{label}</p>
      <BarcodeDisplay code={item.code} format={item.format_barcode} className="w-full max-w-xs" />
      {type === 'carte' && (
        <>
          <p className="text-slate-500">Solde : {Number((item as CarteCadeau).montant_restant).toFixed(2)} €</p>
          <button
            onClick={() => navigate(`/historique/${id}`)}
            className="bg-green-500 text-white rounded-xl px-6 py-3 font-semibold"
          >
            Marquer une utilisation
          </button>
        </>
      )}
      <button onClick={() => navigate(-1)} className="text-slate-400 text-sm">← Retour</button>
    </div>
  )
}
