import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useEnseignes } from '../hooks/useEnseignes'
import { SearchBar } from '../components/SearchBar'
import { EnseigneCard } from '../components/EnseigneCard'

export function AccueilPage() {
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [newNom, setNewNom] = useState('')
  const [error, setError] = useState('')
  const { enseignes, stats, loading, addEnseigne } = useEnseignes(search)
  const navigate = useNavigate()

  const handleAdd = async () => {
    if (!newNom.trim()) return
    const { error } = await addEnseigne(newNom.trim())
    if (error) { setError(error.message); return }
    setError('')
    setNewNom('')
    setShowAdd(false)
  }

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between pt-2">
        <h1 className="text-xl font-bold">Mes enseignes</h1>
        <button onClick={() => setShowAdd(true)} aria-label="Ajouter une enseigne" className="bg-violet-600 rounded-full w-8 h-8 flex items-center justify-center text-lg">+</button>
      </div>
      <SearchBar value={search} onChange={setSearch} placeholder="Rechercher une enseigne..." />
      {showAdd && (
        <div className="flex gap-2">
          <input
            autoFocus
            value={newNom}
            onChange={e => setNewNom(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAdd()}
            placeholder="Nom de l'enseigne"
            className="flex-1 bg-slate-800 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-violet-500"
          />
          <button onClick={handleAdd} className="bg-violet-600 rounded-lg px-3 py-2 text-sm">Ajouter</button>
          <button onClick={() => setShowAdd(false)} className="text-slate-400 px-2">✕</button>
        </div>
      )}
      {error && <p className="text-red-400 text-sm">{error}</p>}
      {loading ? (
        <div className="text-slate-400 text-center py-8">Chargement...</div>
      ) : enseignes.length === 0 ? (
        <div className="text-slate-400 text-center py-8">
          {search ? 'Aucune enseigne trouvée' : 'Ajoute ta première enseigne'}
        </div>
      ) : (
        <div className="space-y-2">
          {enseignes.map(e => (
            <EnseigneCard
              key={e.id}
              enseigne={e}
              nbCartes={stats[e.id]?.nbCartes ?? 0}
              nbCodes={stats[e.id]?.nbCodes ?? 0}
              onClick={() => navigate(`/enseigne/${e.id}`)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
