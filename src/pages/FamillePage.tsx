import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { LogoTile } from '../components/LogoTile'
import { Avatar } from '../components/Avatar'
import { useToast } from '../hooks/useToast'
import { useAuth } from '../hooks/useAuth'
import { useFamille } from '../hooks/useFamille'
import { useShared } from '../hooks/useShared'
import { euro, valeurTxt } from '../lib/ui'
import { displayName, memberAvatar, toCarteDisplay, toCodeDisplay, toEnseigneDisplay } from '../lib/display'
import type { Enseigne } from '../lib/types'

function SetupFamille({ onCreate, onJoin }: {
  onCreate: (nom: string) => Promise<void>
  onJoin: (code: string) => Promise<void>
}) {
  const [nom, setNom] = useState('')
  const [code, setCode] = useState('')
  return (
    <>
      <div className="pad">
        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontWeight: 700, fontSize: 17 }}>Créer une famille</div>
          <div className="dim" style={{ fontSize: 13, fontWeight: 600, marginTop: 4, marginBottom: 14 }}>Partage tes cartes et codes avec ton foyer.</div>
          <input className="field" placeholder="Ex : Famille Martin" value={nom} onChange={e => setNom(e.target.value)} />
          <button className="btn btn-primary" style={{ marginTop: 12 }} disabled={!nom.trim()} onClick={() => onCreate(nom.trim())}>
            <Icon name="plus" size={18} /> Créer
          </button>
        </div>
      </div>
      <div className="pad" style={{ marginTop: 16 }}>
        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontWeight: 700, fontSize: 17 }}>Rejoindre une famille</div>
          <div className="dim" style={{ fontSize: 13, fontWeight: 600, marginTop: 4, marginBottom: 14 }}>Saisis le code d'invitation reçu.</div>
          <input className="field num" placeholder="X7K2" maxLength={8} value={code} onChange={e => setCode(e.target.value.toUpperCase())} style={{ letterSpacing: '0.28em', textAlign: 'center', fontSize: 22, fontWeight: 700 }} />
          <button className="btn btn-ghost" style={{ marginTop: 12 }} disabled={!code.trim()} onClick={() => onJoin(code.trim())}>
            Rejoindre
          </button>
        </div>
      </div>
    </>
  )
}

export function FamillePage() {
  const navigate = useNavigate()
  const flash = useToast()
  const { session } = useAuth()
  const { famille, membres, avatars, loading, creer, rejoindre, quitter } = useFamille()
  const { cartes, codes } = useShared(famille?.id ?? null)
  const me = displayName(session?.user.email)
  const userId = session?.user.id ?? ''

  const shared = [
    ...cartes.map(c => ({ ...toCarteDisplay(c), kind: 'carte' as const, enseigne: c.enseignes })),
    ...codes.map(c => ({ ...toCodeDisplay(c), kind: 'code' as const, enseigne: c.enseignes })),
  ]

  const copy = async () => {
    if (!famille) return
    await navigator.clipboard?.writeText(famille.invite_code)
    flash('Code copié !')
  }

  const share = async () => {
    if (!famille) return
    const text = `Rejoins ma famille sur MoinsPauvre avec le code ${famille.invite_code}`
    if (navigator.share) await navigator.share({ text, url: window.location.origin }).catch(() => {})
    else { await navigator.clipboard?.writeText(text); flash('Invitation copiée') }
  }

  const leave = async () => {
    const { error } = await quitter(userId)
    flash(error ? error.message : 'Tu as quitté la famille')
  }

  return (
    <div className="screen scr-enter">
      <div className="scroll" style={{ paddingBottom: 'calc(var(--tabbar) + 14px)' }}>
        <div className="head" style={{ paddingTop: 'calc(var(--statusbar) - 30px)' }}>
          <div className="h1" style={{ fontSize: 30 }}>Ma famille</div>
        </div>

        {!loading && !famille && (
          <SetupFamille
            onCreate={async nom => { const { error } = await creer(nom, me); flash(error ? error.message : 'Famille créée') }}
            onJoin={async code => { const { error } = await rejoindre(code, me); flash(error ? error.message : 'Bienvenue !') }}
          />
        )}

        {famille && (
          <>
            {/* invite card */}
            <div className="pad">
              <div className="card" style={{ padding: 20, position: 'relative', overflow: 'hidden' }}>
                <div style={{ fontWeight: 700, fontSize: 17 }}>{famille.nom}</div>
                <div className="dim" style={{ fontSize: 13, fontWeight: 600, marginTop: 2 }}>{membres.length} membre{membres.length > 1 ? 's' : ''} · {shared.length} partage{shared.length > 1 ? 's' : ''}</div>

                <div style={{ display: 'flex', marginTop: 16 }}>
                  {membres.map((m, i) => (
                    <div key={m.user_id} style={{ marginLeft: i ? -10 : 0, position: 'relative', zIndex: membres.length - i }}>
                      <div style={{ borderRadius: 999, boxShadow: '0 0 0 3px var(--surface)' }}><Avatar member={memberAvatar(m.display_name ?? '?')} avatar={avatars[m.user_id]} size={42} /></div>
                    </div>
                  ))}
                </div>

                <div className="hr" style={{ margin: '18px 0' }} />
                <div className="dim" style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 8 }}>Code d'invitation</div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <div className="num" style={{ flex: 1, fontSize: 30, fontWeight: 700, letterSpacing: '0.28em', background: 'var(--surface-2)', borderRadius: 14, padding: '12px 18px', textAlign: 'center', boxShadow: 'inset 0 0 0 1px var(--border)' }}>{famille.invite_code}</div>
                  <button className="iconbtn" aria-label="Copier le code" style={{ width: 50, height: 50 }} onClick={copy}><Icon name="copy" size={22} /></button>
                  <button className="iconbtn" aria-label="Partager l'invitation" style={{ width: 50, height: 50, background: 'var(--accent-soft)', color: 'var(--accent-2)' }} onClick={share}><Icon name="share" size={21} /></button>
                </div>
              </div>
            </div>

            {/* members list */}
            <div className="pad" style={{ marginTop: 24 }}>
              <div className="eyebrow" style={{ marginBottom: 12 }}>Membres</div>
              <div className="card" style={{ overflow: 'hidden' }}>
                {membres.map(m => (
                  <div key={m.user_id} className="row" style={{ cursor: 'default' }}>
                    <Avatar member={memberAvatar(m.display_name ?? '?')} avatar={avatars[m.user_id]} size={42} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>{m.display_name ?? 'Membre'}{m.user_id === userId ? ' (toi)' : ''}</div>
                      <div className="dim" style={{ fontSize: 12.5, fontWeight: 600 }}>{m.role === 'owner' ? 'Administrateur' : 'Membre'}</div>
                    </div>
                    {m.role === 'owner' && <span className="pill pill-blue">Admin</span>}
                  </div>
                ))}
              </div>
            </div>

            {/* shared items */}
            <div className="pad" style={{ marginTop: 24 }}>
              <div className="eyebrow" style={{ marginBottom: 12 }}>Codes &amp; cartes partagés</div>
              <div className="card" style={{ overflow: 'hidden' }}>
                {shared.map(s => {
                  const e = s.enseigne ? toEnseigneDisplay(s.enseigne as Enseigne) : null
                  return (
                    <button key={s.id} className="row" onClick={() => navigate(`/barcode/${s.kind}/${s.id}`)}>
                      {e && <LogoTile enseigne={e} size={44} />}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 15 }}>{s.label}</div>
                        <div className="dim" style={{ fontSize: 12.5, fontWeight: 600 }}>{e?.nom} · {s.kind === 'carte' ? euro(s.montantRestant) : valeurTxt(s)}</div>
                      </div>
                      <Icon name="chev" size={18} color="var(--dim)" />
                    </button>
                  )
                })}
                {shared.length === 0 && (
                  <div style={{ padding: '26px 20px', textAlign: 'center' }} className="muted">Rien de partagé pour l'instant. Choisis « Famille » en ajoutant une carte ou un code.</div>
                )}
              </div>
            </div>

            <div className="pad" style={{ marginTop: 24 }}>
              <button className="btn btn-ghost" onClick={leave}>Quitter la famille</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
