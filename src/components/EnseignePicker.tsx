import { useMemo, useState } from 'react'
import { Icon } from './Icon'
import { LogoTile } from './LogoTile'
import { toEnseigneDisplay } from '../lib/display'
import { normalize, recentEnseigneIds, searchByNom } from '../lib/search'
import type { Enseigne } from '../lib/types'

interface Props {
  enseignes: Enseigne[]
  stats: Record<string, { nbCartes: number; nbCodes: number }>
  picked: string | null
  newNom: string | null
  onPick: (id: string) => void
  onCreate: (nom: string) => void
  onClear: () => void
}

export function EnseignePicker({ enseignes, stats, picked, newNom, onPick, onCreate, onClear }: Props) {
  const [q, setQ] = useState('')

  const suggestions = useMemo(() => {
    const byId = new Map(enseignes.map(e => [e.id, e]))
    const recent = recentEnseigneIds().map(id => byId.get(id)).filter((e): e is Enseigne => !!e)
    const used = enseignes
      .filter(e => (stats[e.id]?.nbCartes ?? 0) + (stats[e.id]?.nbCodes ?? 0) > 0)
      .sort((a, b) => (stats[b.id].nbCartes + stats[b.id].nbCodes) - (stats[a.id].nbCartes + stats[a.id].nbCodes))
    const seen = new Set<string>()
    return [...recent, ...used].filter(e => !seen.has(e.id) && seen.add(e.id)).slice(0, 8)
  }, [enseignes, stats])

  const results = useMemo(() => searchByNom(enseignes, q), [enseignes, q])
  const exact = results.some(e => normalize(e.nom) === normalize(q))

  const selected = picked ? enseignes.find(e => e.id === picked) : null
  if (selected || newNom) {
    const en = toEnseigneDisplay(selected ?? { nom: newNom } as Enseigne)
    return (
      <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12 }}>
        <LogoTile enseigne={en} size={42} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 16 }}>{en.nom}</div>
          {!selected && <div className="dim" style={{ fontSize: 12.5, fontWeight: 600, marginTop: 2 }}>Nouvelle enseigne</div>}
        </div>
        <button className="chip" onClick={() => { setQ(''); onClear() }}>Changer</button>
      </div>
    )
  }

  const list = q.trim() ? results : suggestions

  return (
    <div>
      <div style={{ position: 'relative' }}>
        <Icon name="search" size={19} color="var(--dim)" style={{ position: 'absolute', left: 15, top: 15 }} />
        <input
          className="field"
          style={{ paddingLeft: 44 }}
          placeholder="Rechercher une enseigne…"
          value={q}
          onChange={e => setQ(e.target.value)}
          onKeyDown={e => {
            if (e.key !== 'Enter' || !q.trim()) return
            if (results[0]) onPick(results[0].id)
            else onCreate(q.trim())
          }}
          autoComplete="off"
          enterKeyHint="done"
        />
      </div>
      {!q.trim() && suggestions.length > 0 && (
        <div className="eyebrow" style={{ margin: '14px 0 8px' }}>Tes enseignes</div>
      )}
      {(list.length > 0 || (q.trim() && !exact)) && (
        <div className="card" style={{ overflow: 'hidden', marginTop: q.trim() ? 10 : 0 }}>
          {list.map(row => {
            const en = toEnseigneDisplay(row)
            return (
              <button key={en.id} className="row" style={{ padding: '10px 14px' }} onClick={() => onPick(en.id)}>
                <LogoTile enseigne={en} size={38} />
                <div style={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: 15 }}>{en.nom}</div>
                <Icon name="chev" size={16} color="var(--dim)" />
              </button>
            )
          })}
          {q.trim() && !exact && (
            <button className="row" style={{ padding: '10px 14px' }} onClick={() => onCreate(q.trim())}>
              <div style={{ width: 38, height: 38, borderRadius: 11, background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Icon name="plus" size={18} />
              </div>
              <div style={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: 15 }}>Créer « {q.trim()} »</div>
            </button>
          )}
        </div>
      )}
    </div>
  )
}
