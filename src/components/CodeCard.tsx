import { type CodePromo } from '../lib/types'
import { VisibilityBadge } from './VisibilityBadge'

interface Props {
  code: CodePromo
  onClick: () => void
  onArchiver: () => void
}

export function CodeCard({ code, onClick, onArchiver }: Props) {
  const valeurLabel = code.valeur
    ? code.type_valeur === 'pct' ? `-${code.valeur}%` : `-${code.valeur}€`
    : null

  return (
    <div className="bg-slate-800 rounded-xl p-4 flex items-center gap-3">
      <div className="flex-1 min-w-0">
        <p className="font-mono font-semibold tracking-wider truncate">{code.code}</p>
        {valeurLabel && <p className="text-yellow-400 text-sm font-semibold">{valeurLabel}</p>}
        {code.visibility === 'family' && <VisibilityBadge />}
      </div>
      <button onClick={onClick} className="bg-violet-600 rounded-lg px-3 py-2 text-sm font-semibold">Afficher</button>
      <button onClick={onArchiver} aria-label="Archiver" className="text-slate-400 px-2 text-sm">📦</button>
    </div>
  )
}
