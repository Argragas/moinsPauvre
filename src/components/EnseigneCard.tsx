import { type Enseigne } from '../lib/types'

interface Props {
  enseigne: Enseigne
  nbCartes: number
  nbCodes: number
  onClick: () => void
}

export function EnseigneCard({ enseigne, nbCartes, nbCodes, onClick }: Props) {
  return (
    <button
      onClick={onClick}
      className="w-full bg-slate-800 rounded-xl p-4 flex items-center gap-3 hover:bg-slate-700 transition-colors text-left"
    >
      {enseigne.logo_url ? (
        <img
          src={enseigne.logo_url}
          alt={enseigne.nom}
          className="w-10 h-10 rounded-lg object-contain bg-white p-1"
          onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
        />
      ) : (
        <div className="w-10 h-10 rounded-lg bg-slate-600 flex items-center justify-center text-lg">🛍</div>
      )}
      <div className="flex-1 min-w-0">
        <p className="font-semibold truncate">{enseigne.nom}</p>
        <p className="text-sm text-slate-400">
          {[
            nbCartes > 0 && `${nbCartes} carte${nbCartes > 1 ? 's' : ''}`,
            nbCodes > 0 && `${nbCodes} code${nbCodes > 1 ? 's' : ''}`,
          ].filter(Boolean).join(' · ') || 'Aucun code'}
        </p>
      </div>
      {enseigne.cashback_pct != null && enseigne.cashback_pct > 0 && (
        <span className="text-green-400 text-sm font-semibold shrink-0">{enseigne.cashback_pct}%</span>
      )}
      <span className="text-slate-500">›</span>
    </button>
  )
}
