import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { LogoTile } from '../components/LogoTile'
import { Avatar } from '../components/Avatar'
import { CashbackPill } from '../components/CashbackPill'
import { AvatarSheet } from '../components/AvatarSheet'
import { useToast } from '../hooks/useToast'
import { useAuth } from '../hooks/useAuth'
import { useEnseignes } from '../hooks/useEnseignes'
import { useSavings } from '../hooks/useSavings'
import { useProfil } from '../hooks/useProfil'
import { euro } from '../lib/ui'
import { displayName, toEnseigneDisplay } from '../lib/display'

export function AccueilPage() {
  const navigate = useNavigate()
  const flash = useToast()
  const [q, setQ] = useState('')
  const { session, logout } = useAuth()
  const [showProfil, setShowProfil] = useState(false)
  const { avatar, choisirAvatar } = useProfil(session?.user.id)
  const { enseignes, stats, loading } = useEnseignes()
  const { total, months } = useSavings()

  const name = displayName(session?.user.email)
  const me = { initials: name.slice(0, 2).toUpperCase(), color: '#3E7BFA' }
  const greeting = new Date().getHours() < 18 ? 'Bonjour' : 'Bonsoir'
  const list = enseignes
    .filter(e => e.nom.toLowerCase().includes(q.toLowerCase()))
    .map(toEnseigneDisplay)
  const peak = Math.max(1, ...months)
  const countFor = (id: string) => ({
    cartes: stats[id]?.nbCartes ?? 0,
    codes: stats[id]?.nbCodes ?? 0,
  })

  return (
    <div className="screen scr-enter">
      <div className="scroll" style={{ paddingBottom: 'calc(var(--tabbar) + 14px)' }}>
        {/* greeting */}
        <div className="head" style={{ justifyContent: 'space-between', paddingTop: 'calc(var(--statusbar) - 38px)' }}>
          <div>
            <div className="dim" style={{ fontSize: 13, fontWeight: 700 }}>{greeting} {name}</div>
            <div className="h2" style={{ marginTop: 2 }}>Vos enseignes</div>
          </div>
          <button className="iconbtn" aria-label="Mon profil" onClick={() => setShowProfil(true)}>
            <Avatar member={me} avatar={avatar} size={42} />
          </button>
        </div>

        {/* savings hero */}
        <div className="pad">
          <div className="rise" style={{
            background: 'var(--grad-hero)', borderRadius: 'var(--r-xl)', padding: '20px 22px',
            position: 'relative', overflow: 'hidden', boxShadow: '0 18px 40px -16px rgba(70,90,230,0.6)',
          }}>
            <div style={{ position: 'absolute', right: -30, top: -30, width: 140, height: 140, borderRadius: '50%', background: 'rgba(255,255,255,0.10)' }} />
            <div style={{ position: 'relative' }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.7)' }}>Utilisé cette année</div>
              <div className="num" style={{ fontSize: 44, fontWeight: 700, marginTop: 4, color: '#fff' }}>{euro(total)}</div>
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 14, gap: 16 }}>
                <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.82)', fontWeight: 600, lineHeight: 1.4 }}>
                  via tes cartes<br />cadeaux
                </div>
                <div className="spark" style={{ width: 110 }}>
                  {months.map((v, i) => <i key={i} className={i === months.length - 1 ? 'hot' : ''} style={{ height: Math.max(6, (v / peak) * 100) + '%' }} />)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* search */}
        <div className="pad" style={{ marginTop: 18 }}>
          <div style={{ position: 'relative' }}>
            <Icon name="search" size={19} color="var(--dim)" style={{ position: 'absolute', left: 15, top: 15 }} />
            <input className="field" style={{ paddingLeft: 44 }} placeholder="Rechercher une enseigne…" value={q} onChange={e => setQ(e.target.value)} />
          </div>
        </div>

        {/* enseignes list */}
        <div className="pad" style={{ marginTop: 16 }}>
          <div className="card" style={{ overflow: 'hidden' }}>
            {list.map(e => {
              const c = countFor(e.id)
              return (
                <button key={e.id} className="row" onClick={() => navigate(`/enseigne/${e.id}`)}>
                  <LogoTile enseigne={e} size={46} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>{e.nom}</div>
                    <div className="dim" style={{ fontSize: 13, fontWeight: 600, marginTop: 2 }}>
                      {c.cartes > 0 && `${c.cartes} carte${c.cartes > 1 ? 's' : ''}`}
                      {c.cartes > 0 && c.codes > 0 && ' · '}
                      {c.codes > 0 && `${c.codes} code${c.codes > 1 ? 's' : ''}`}
                      {c.cartes === 0 && c.codes === 0 && 'Aucun code'}
                    </div>
                  </div>
                  <CashbackPill pct={e.cashbackPct} />
                  <Icon name="chev" size={18} color="var(--dim)" />
                </button>
              )
            })}
            {!loading && list.length === 0 && (
              <div style={{ padding: '34px 20px', textAlign: 'center' }}>
                <div className="muted" style={{ fontWeight: 600 }}>{q ? `Aucune enseigne « ${q} »` : 'Ajoute ta première carte ou ton premier code'}</div>
                <button className="btn btn-ghost btn-sm" style={{ marginTop: 14 }} onClick={() => navigate(q ? `/ajout?nouvelle=${encodeURIComponent(q)}` : '/ajout')}>
                  <Icon name="plus" size={16} /> L'ajouter
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      <button className="fab" onClick={() => navigate('/ajout')}><Icon name="plus" size={26} stroke={2.4} /></button>
      {showProfil && (
        <AvatarSheet
          name={name}
          initials={me}
          current={avatar}
          onPick={async next => { const { error } = await choisirAvatar(next); if (error) flash(error.message) }}
          onLogout={logout}
          onClose={() => setShowProfil(false)}
        />
      )}
    </div>
  )
}
