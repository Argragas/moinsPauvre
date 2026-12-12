import { useParams, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useCartes } from '../hooks/useCartes'
import { useCodes } from '../hooks/useCodes'
import { useAuth } from '../hooks/useAuth'
import { type Enseigne } from '../lib/types'
import { CarteCard } from '../components/CarteCard'
import { CodeCard } from '../components/CodeCard'

export function EnseignePage() {
  const { id = '' } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { session } = useAuth()
  const [enseigne, setEnseigne] = useState<Enseigne | null>(null)
  const { cartes, archiver: archiverCarte } = useCartes(id)
  const { codes, archiver: archiverCode } = useCodes(id)

  useEffect(() => {
    supabase.from('enseignes').select('*').eq('id', id).single().then(({ data }) => setEnseigne(data as Enseigne | null))
  }, [id])

  if (!enseigne) return <div className="p-4 text-slate-400">Chargement...</div>

  const userId = session?.user.id ?? ''

  return (
    <div className="p-4 space-y-6">
      <div className="flex items-center gap-3 pt-2">
        <button onClick={() => navigate(-1)} aria-label="Retour" className="text-slate-400">←</button>
        {enseigne.logo_url && (
          <img src={enseigne.logo_url} alt={enseigne.nom} className="w-10 h-10 rounded-lg object-contain bg-white p-1"
            onError={e => { (e.target as HTMLImageElement).style.display = 'none' }} />
        )}
        <h1 className="text-xl font-bold">{enseigne.nom}</h1>
      </div>

      {enseigne.cashback_pct != null && enseigne.cashback_pct > 0 && (
        <div className="bg-green-900/30 border border-green-800 rounded-xl p-3 flex items-center justify-between">
          <span className="text-sm text-green-300">Cashback disponible</span>
          <span className="text-green-400 font-bold text-lg">{enseigne.cashback_pct}%</span>
        </div>
      )}

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-300">Cartes cadeaux</h2>
          <button onClick={() => navigate(`/ajout?enseigneId=${id}&type=carte`)} className="text-violet-400 text-sm">+ Ajouter</button>
        </div>
        {cartes.length === 0 ? (
          <p className="text-slate-500 text-sm">Aucune carte</p>
        ) : (
          cartes.map(c => (
            <CarteCard
              key={c.id}
              carte={c}
              onClick={() => navigate(`/barcode/carte/${c.id}`)}
              onHistorique={() => navigate(`/historique/${c.id}`)}
              onArchiver={() => archiverCarte(c.id, userId)}
            />
          ))
        )}
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-300">Codes promo</h2>
          <button onClick={() => navigate(`/ajout?enseigneId=${id}&type=code`)} className="text-violet-400 text-sm">+ Ajouter</button>
        </div>
        {codes.length === 0 ? (
          <p className="text-slate-500 text-sm">Aucun code</p>
        ) : (
          codes.map(c => (
            <CodeCard
              key={c.id}
              code={c}
              onClick={() => navigate(`/barcode/code/${c.id}`)}
              onArchiver={() => archiverCode(c.id, userId)}
            />
          ))
        )}
      </section>
    </div>
  )
}
