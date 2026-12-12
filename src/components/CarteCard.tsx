import { type CarteCadeau } from '../lib/types'
import { VisibilityBadge } from './VisibilityBadge'

interface Props {
  carte: CarteCadeau
  onClick: () => void
  onHistorique: () => void
  onArchiver: () => void
}

export function CarteCard({ carte, onClick, onHistorique, onArchiver }: Props) {
  const initial = Number(carte.montant_initial)
  const restant = Number(carte.montant_restant)
  const pct = initial > 0 ? (restant / initial) * 100 : 0
  return (
    <div className="bg-slate-800 rounded-xl p-4 space-y-3">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-semibold">{carte.label || 'Carte cadeau'}</p>
          <p className="text-2xl font-bold text-green-400">{restant.toFixed(2)} €</p>
          <p className="text-xs text-slate-400">Initial : {initial.toFixed(2)} €</p>
        </div>
        {carte.visibility === 'family' && <VisibilityBadge />}
      </div>
      <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
        <div className="h-full bg-green-400 rounded-full transition-all" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex gap-2">
        <button onClick={onClick} className="flex-1 bg-violet-600 rounded-lg py-2 text-sm font-semibold">Afficher</button>
        <button onClick={onHistorique} className="flex-1 bg-slate-700 rounded-lg py-2 text-sm">Historique</button>
        <button onClick={onArchiver} aria-label="Archiver" className="bg-slate-700 rounded-lg px-3 py-2 text-sm text-slate-400">📦</button>
      </div>
    </div>
  )
}
