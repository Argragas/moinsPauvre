import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { LogoTile } from '../components/LogoTile'
import { FamilyBadge } from '../components/FamilyBadge'
import { useWallet } from '../hooks/useWallet'
import { euro, valeurTxt } from '../lib/ui'
import { toCarteDisplay, toCodeDisplay, toEnseigneDisplay } from '../lib/display'
import { normalize } from '../lib/search'

type Filtre = 'tout' | 'cartes' | 'codes'

export function PortefeuillePage() {
  const navigate = useNavigate()
  const { cartes, codes, loading } = useWallet()
  const [filtre, setFiltre] = useState<Filtre>('tout')
  const [q, setQ] = useState('')

  const match = (...texts: (string | null | undefined)[]) =>
    !q.trim() || texts.some(t => t && normalize(t).includes(normalize(q)))

  const cartesList = cartes
    .filter(c => match(c.enseignes?.nom, c.label))
    .map(c => ({ c: toCarteDisplay(c), e: c.enseignes ? toEnseigneDisplay(c.enseignes) : null }))
    .sort((a, b) => b.c.montantRestant - a.c.montantRestant)
  const codesList = codes
    .filter(c => match(c.enseignes?.nom, c.label, c.code))
    .map(c => ({ c: toCodeDisplay(c), e: c.enseignes ? toEnseigneDisplay(c.enseignes) : null }))
  const solde = cartes.reduce((s, c) => s + Number(c.montant_restant), 0)
  const showCartes = filtre !== 'codes' && cartesList.length > 0
  const showCodes = filtre !== 'cartes' && codesList.length > 0
  const empty = cartes.length === 0 && codes.length === 0

  return (
    <div className="screen scr-enter">
      <div className="scroll" style={{ paddingBottom: 'calc(var(--tabbar) + 14px)' }}>
        <div className="head" style={{ paddingTop: 'calc(var(--statusbar) - 30px)' }}>
          <div>
            <div className="h1" style={{ fontSize: 30 }}>Mes cartes</div>
            <div className="dim" style={{ fontSize: 13.5, fontWeight: 600, marginTop: 2 }}>
              {cartes.length} carte{cartes.length > 1 ? 's' : ''} · {euro(solde)} disponibles · {codes.length} code{codes.length > 1 ? 's' : ''}
            </div>
          </div>
        </div>

        {!empty && (
          <div className="pad" style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 6 }}>
            <div style={{ position: 'relative' }}>
              <Icon name="search" size={19} color="var(--dim)" style={{ position: 'absolute', left: 15, top: 15 }} />
              <input className="field" style={{ paddingLeft: 44 }} placeholder="Rechercher…" value={q} onChange={e => setQ(e.target.value)} />
            </div>
            <div className="seg">
              <button className={filtre === 'tout' ? 'on' : ''} onClick={() => setFiltre('tout')}>Tout</button>
              <button className={filtre === 'cartes' ? 'on' : ''} onClick={() => setFiltre('cartes')}>🎁 Cartes</button>
              <button className={filtre === 'codes' ? 'on' : ''} onClick={() => setFiltre('codes')}>🏷️ Bons</button>
            </div>
          </div>
        )}

        {showCartes && (
          <div className="pad" style={{ marginTop: 22 }}>
            <div className="eyebrow" style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon name="gift" size={15} color="var(--dim)" /> Cartes cadeaux
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {cartesList.map(({ c, e }) => {
                const pct = c.montantInitial ? Math.max(4, (c.montantRestant / c.montantInitial) * 100) : 0
                const vide = c.montantRestant <= 0
                return (
                  <button key={c.id} className="card" onClick={() => navigate(`/barcode/carte/${c.id}`)} style={{ padding: 16, textAlign: 'left', cursor: 'pointer', border: 'none', display: 'block', width: '100%', fontFamily: 'var(--font)', color: 'var(--text)', opacity: vide ? 0.55 : 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      {e && <LogoTile enseigne={e} size={42} />}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 15.5 }}>{e?.nom}</div>
                        <div className="dim" style={{ fontSize: 12.5, fontWeight: 600, marginTop: 2 }}>{c.label}</div>
                      </div>
                      {c.visibility === 'family' && <FamilyBadge small />}
                      <div style={{ textAlign: 'right' }}>
                        <div className="num" style={{ fontSize: 20, fontWeight: 700 }}>{euro(c.montantRestant)}</div>
                        <div className="dim" style={{ fontSize: 12, fontWeight: 600 }}>/ {euro(c.montantInitial)}</div>
                      </div>
                    </div>
                    <div className="bar" style={{ marginTop: 12 }}><i style={{ width: (vide ? 0 : pct) + '%' }} /></div>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {showCodes && (
          <div className="pad" style={{ marginTop: 24 }}>
            <div className="eyebrow" style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon name="tag" size={15} color="var(--dim)" /> Bons et codes promo
            </div>
            <div className="card" style={{ overflow: 'hidden' }}>
              {codesList.map(({ c, e }) => (
                <button key={c.id} className="row" onClick={() => navigate(`/barcode/code/${c.id}`)}>
                  {e && <LogoTile enseigne={e} size={42} />}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{e?.nom}</div>
                    <div className="dim" style={{ fontSize: 12.5, fontWeight: 600, marginTop: 2 }}>{c.label}</div>
                  </div>
                  {c.visibility === 'family' && <FamilyBadge small />}
                  {c.valeur > 0 && <span className="num" style={{ fontSize: 14, fontWeight: 700, color: 'var(--accent-2)' }}>{valeurTxt(c)}</span>}
                  <Icon name="chev" size={18} color="var(--dim)" />
                </button>
              ))}
            </div>
          </div>
        )}

        {!loading && !empty && !showCartes && !showCodes && (
          <div className="pad muted" style={{ marginTop: 30, textAlign: 'center', fontWeight: 600 }}>Aucun résultat</div>
        )}

        {!loading && empty && (
          <div className="pad">
            <div className="card" style={{ padding: '46px 24px', textAlign: 'center', marginTop: 12 }}>
              <div style={{ width: 56, height: 56, borderRadius: 17, background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                <Icon name="wallet" size={26} color="var(--dim)" />
              </div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>Aucune carte pour l'instant</div>
              <div className="muted" style={{ fontSize: 14, fontWeight: 600, marginTop: 6 }}>Tes cartes cadeaux et bons d'achat apparaîtront ici.</div>
            </div>
          </div>
        )}
      </div>
      <button className="fab" onClick={() => navigate('/ajout')}><Icon name="plus" size={26} stroke={2.4} /></button>
    </div>
  )
}
