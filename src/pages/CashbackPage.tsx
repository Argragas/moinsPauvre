import { Icon } from '../components/Icon'
import { LogoTile } from '../components/LogoTile'
import { useToast } from '../hooks/useToast'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useEnseignes } from '../hooks/useEnseignes'
import { euro } from '../lib/ui'
import { toEnseigneDisplay, toOffreDisplay } from '../lib/display'
import type { CashbackSource, Enseigne, Offre } from '../lib/types'

const SRC_COLOR: Record<CashbackSource, string> = { igraal: '#E2007A', widilo: '#00B5A5', joko: '#7A4CFF', uneo: '#0F8A5F', manual: '#5A6479' }

const SRC_NAME: Record<CashbackSource, string> = { igraal: 'iGraal', widilo: 'Widilo', joko: 'Joko', uneo: 'Unéo', manual: 'Manuel' }

export function CashbackPage() {
  const flash = useToast()
  const { enseignes, reload } = useEnseignes()
  const [offres, setOffres] = useState<(Offre & { enseignes: Enseigne | null })[]>([])
  const [showManual, setShowManual] = useState(false)
  const [mEnseigne, setMEnseigne] = useState('')
  const [mPct, setMPct] = useState('')
  const [mCond, setMCond] = useState('')

  useEffect(() => {
    let active = true
    supabase.from('offres').select('*, enseignes(*)').eq('kind', 'giftcard').order('scraped_at', { ascending: false })
      .then(({ data }) => {
        if (!active) return
        const seen = new Set<string>()
        setOffres(((data ?? []) as (Offre & { enseignes: Enseigne | null })[]).filter(o => {
          const k = `${o.enseigne_id}:${o.source}`
          if (seen.has(k)) return false
          seen.add(k)
          return true
        }))
      })
    return () => { active = false }
  }, [])

  const withCb = enseignes
    .filter(e => e.cashback_pct != null)
    .map(toEnseigneDisplay)
    .sort((a, b) => (b.cashbackPct ?? 0) - (a.cashbackPct ?? 0))

  const sources = (Object.keys(SRC_NAME) as CashbackSource[])
    .map(id => {
      const rows = enseignes.filter(e => e.cashback_source === id)
      const last = rows.map(e => e.cashback_updated_at).filter(Boolean).sort().pop()
      return { id, nom: SRC_NAME[id], color: SRC_COLOR[id], enseignes: rows.length, maj: last ? new Date(last).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '—' }
    })
    .filter(s => s.enseignes > 0)

  const saveManual = async () => {
    const pct = parseFloat(mPct)
    const target = mEnseigne || enseignes[0]?.id
    if (!target || !(pct >= 0)) { flash('Choisis une enseigne et un taux'); return }
    const { error } = await supabase.from('enseignes').update({
      cashback_pct: pct,
      cashback_source: 'manual',
      cashback_conditions: mCond.trim() || null,
      cashback_updated_at: new Date().toISOString(),
    }).eq('id', target)
    if (error) { flash(error.message); return }
    flash('Taux enregistré')
    setShowManual(false)
    setMPct('')
    setMCond('')
    reload()
  }

  return (
    <div className="screen scr-enter">
      <div className="scroll" style={{ paddingBottom: 'calc(var(--tabbar) + 14px)' }}>
        <div className="head" style={{ paddingTop: 'calc(var(--statusbar) - 30px)' }}>
          <div className="h1" style={{ fontSize: 30 }}>Cashback</div>
        </div>

        {/* sources */}
        <div className="pad">
          <div className="eyebrow" style={{ marginBottom: 12 }}>Sources</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {sources.map(s => (
              <div key={s.id} className="card" style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 13 }}>
                <div style={{ width: 44, height: 44, borderRadius: 13, background: s.color + '22', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Icon name={s.id === 'manual' ? 'settings' : 'bolt'} size={21} color={s.color === '#5A6479' ? 'var(--muted)' : s.color} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{s.nom}</div>
                  <div className="dim" style={{ fontSize: 12.5, fontWeight: 600 }}>{s.enseignes} enseigne{s.enseignes > 1 ? 's' : ''} · maj {s.maj}</div>
                </div>
              </div>
            ))}
          </div>
          <button className="btn btn-ghost" style={{ marginTop: 12 }} onClick={() => setShowManual(v => !v)}>
            <Icon name="plus" size={18} /> Saisir un taux manuel
          </button>
          {showManual && (
            <div className="card rise" style={{ padding: 16, marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <select className="field" value={mEnseigne || enseignes[0]?.id || ''} onChange={e => setMEnseigne(e.target.value)}>
                {enseignes.map(e => <option key={e.id} value={e.id}>{e.nom}</option>)}
              </select>
              <div style={{ position: 'relative' }}>
                <input className="field num" type="number" step="0.1" min="0" placeholder="Taux" value={mPct} onChange={e => setMPct(e.target.value)} style={{ paddingRight: 44 }} />
                <span className="num" style={{ position: 'absolute', right: 18, top: 14, fontWeight: 700, color: 'var(--dim)' }}>%</span>
              </div>
              <input className="field" placeholder="Conditions (optionnel)" value={mCond} onChange={e => setMCond(e.target.value)} />
              <button className="btn btn-primary" onClick={saveManual}>Enregistrer le taux</button>
            </div>
          )}
        </div>

        {/* rates */}
        <div className="pad" style={{ marginTop: 26 }}>
          <div className="eyebrow" style={{ marginBottom: 12 }}>Taux par enseigne</div>
          <div className="card" style={{ overflow: 'hidden' }}>
            {withCb.map(e => (
              <div key={e.id} className="row" style={{ cursor: 'default' }}>
                <LogoTile enseigne={e} size={42} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{e.nom}</div>
                  <div className="dim" style={{ fontSize: 12, fontWeight: 600 }}>via {e.cashbackSource ? SRC_NAME[e.cashbackSource] : '—'}</div>
                </div>
                <span className="num" style={{ fontSize: 20, fontWeight: 700, color: 'var(--money)' }}>{e.cashbackPct}%</span>
              </div>
            ))}
            {withCb.length === 0 && (
              <div className="muted" style={{ padding: '24px 20px', textAlign: 'center', fontWeight: 600 }}>Aucun taux pour l'instant. Saisis-en un ou lance l'import.</div>
            )}
          </div>
        </div>

        {/* giftcard offres */}
        {offres.length > 0 && <div className="pad" style={{ marginTop: 26 }}>
          <div className="eyebrow" style={{ marginBottom: 12 }}>Cartes cadeaux à prix réduit</div>
          <div className="card" style={{ overflow: 'hidden' }}>
            {offres.map(row => {
              if (!row.enseignes) return null
              const e = toEnseigneDisplay(row.enseignes)
              const o = toOffreDisplay(row)
              return (
                <div key={o.id} className="row" style={{ cursor: 'default' }}>
                  <LogoTile enseigne={e} size={42} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{e.nom}</div>
                    <div className="dim" style={{ fontSize: 12, fontWeight: 600 }}>via {SRC_NAME[o.source]} · {o.montants.map(euro).join(', ')}</div>
                  </div>
                  <span className="pill pill-money">−{o.remisePct}%</span>
                </div>
              )
            })}
          </div>
        </div>}
      </div>
    </div>
  )
}
