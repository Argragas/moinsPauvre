import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { LogoTile } from '../components/LogoTile'
import { Barcode } from '../components/Barcode'
import { useToast } from '../hooks/useToast'
import { useAuth } from '../hooks/useAuth'
import { useFamille } from '../hooks/useFamille'
import { supabase } from '../lib/supabase'
import { lienFichier } from '../hooks/useCartes'
import { euro, fmtLabel, valeurTxt, type CarteCadeauDisplay, type CodePromoDisplay, type EnseigneDisplay } from '../lib/ui'
import { toCarteDisplay, toCodeDisplay, toEnseigneDisplay } from '../lib/display'
import { is2d, isSquare } from '../lib/barcode'
import type { CarteCadeau, CodePromo, Enseigne, Visibility } from '../lib/types'

export function BarcodePage() {
  const { type = '', id = '' } = useParams<{ type: string; id: string }>()
  const navigate = useNavigate()
  const flash = useToast()
  const { session } = useAuth()
  const { famille } = useFamille()
  const [showUse, setShowUse] = useState(false)
  const [showEmpty, setShowEmpty] = useState(false)
  const [montant, setMontant] = useState('')
  const [note, setNote] = useState('')

  const [item, setItem] = useState<CarteCadeauDisplay | CodePromoDisplay | null>(null)
  const [e, setE] = useState<EnseigneDisplay | null>(null)
  const [ownerId, setOwnerId] = useState<string | null>(null)
  const [switching, setSwitching] = useState(false)

  useEffect(() => {
    let active = true
    const table = type === 'carte' ? 'cartes_cadeaux' : 'codes_promo'
    supabase.from(table).select('*, enseignes(*)').eq('id', id).single().then(({ data }) => {
      if (!active) return
      if (!data) { navigate('/', { replace: true }); return }
      const row = data as (CarteCadeau | CodePromo) & { enseignes: Enseigne | null }
      setItem(type === 'carte' ? toCarteDisplay(row as CarteCadeau) : toCodeDisplay(row as CodePromo))
      setOwnerId(row.user_id)
      setE(row.enseignes ? toEnseigneDisplay(row.enseignes) : { id: row.enseigne_id, nom: 'Enseigne', mark: '?', color: '#5A6479', fg: '#fff', logoUrl: null, cashbackPct: null, cashbackSource: null })
    })
    return () => { active = false }
  }, [type, id, navigate])

  // Garde l'écran allumé pendant le scan en caisse
  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    navigator.wakeLock?.request('screen').then(l => { lock = l }).catch(() => {})
    return () => { lock?.release() }
  }, [])

  if (!item || !e) return <div className="barcode-screen" />

  const square = isSquare(item.format)

  const telecharger = async (nom: string) => {
    const { data, error } = await lienFichier(id, nom)
    if (error || !data) { flash('Fichier introuvable'); return }
    window.location.href = data.signedUrl
  }

  const archive = async () => {
    const table = type === 'carte' ? 'cartes_cadeaux' : 'codes_promo'
    const { error } = await supabase.from(table)
      .update({ archived_at: new Date().toISOString(), archived_by: session?.user.id })
      .eq('id', id)
    if (error) { flash(error.message); return }
    flash('Archivé')
    navigate(-1)
  }

  const isOwner = !!session && ownerId === session.user.id

  const toggleVisibility = async () => {
    const next: Visibility = item.visibility === 'family' ? 'personal' : 'family'
    if (next === 'family' && !famille) { flash("Rejoins d'abord une famille"); return }
    setSwitching(true)
    const table = type === 'carte' ? 'cartes_cadeaux' : 'codes_promo'
    const { error } = await supabase.from(table)
      .update({ visibility: next, famille_id: next === 'family' ? famille!.id : null })
      .eq('id', id)
    setSwitching(false)
    if (error) { flash(error.message); return }
    setItem({ ...item, visibility: next })
    flash(next === 'family' ? 'Partagé avec la famille' : 'Repassé en perso')
  }

  const confirmUse = async () => {
    const m = parseFloat(montant)
    if (!(m > 0)) { flash('Saisis le montant dépensé'); return }
    if ('montantRestant' in item && m > item.montantRestant) { flash('Montant supérieur au solde'); return }
    const { error } = await supabase.from('utilisations').insert({
      carte_id: id,
      montant: m,
      note: note.trim() || null,
      date: new Date().toISOString().slice(0, 10),
    })
    if (error) { flash(error.message); return }
    setShowUse(false)
    const reste = Math.round(('montantRestant' in item ? item.montantRestant - m : 0) * 100) / 100
    if ('montantRestant' in item && reste <= 0) {
      setItem({ ...item, montantRestant: 0 })
      setShowEmpty(true)
      return
    }
    flash('Utilisation enregistrée')
    navigate(-1)
  }

  return (
    <div className="barcode-screen">
      {/* header */}
      <div style={{ paddingTop: 'calc(var(--statusbar) + 4px)', padding: '0 18px', display: 'flex', alignItems: 'center', gap: 13, marginTop: 'var(--statusbar)' }}>
        <LogoTile enseigne={e} size={42} />
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 16, color: '#11151F', fontFamily: 'var(--font-display)' }}>{e.nom}</div>
          <div style={{ fontSize: 12.5, fontWeight: 600, color: '#8A93A6' }}>{item.label}</div>
        </div>
        <button onClick={archive} aria-label="Archiver" style={{ width: 40, height: 40, borderRadius: 999, border: 'none', cursor: 'pointer', background: '#EEF0F4', color: '#11151F', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="archive" size={20} />
        </button>
        <button onClick={() => navigate(-1)} aria-label="Fermer" style={{ width: 40, height: 40, borderRadius: 999, border: 'none', cursor: 'pointer', background: '#EEF0F4', color: '#11151F', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="close" size={22} />
        </button>
      </div>

      {/* brightness hint */}
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: 18 }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: '#FFF6E5', color: '#B8791A', padding: '7px 14px', borderRadius: 999, fontSize: 12.5, fontWeight: 700 }}>
          <Icon name="sun" size={15} color="#E0A020" /> Monte la luminosité au maximum
        </div>
      </div>

      {/* visibility */}
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: 10 }}>
        {isOwner ? (
          <button onClick={toggleVisibility} disabled={switching} aria-label={item.visibility === 'family' ? 'Repasser en perso' : 'Partager avec la famille'} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, border: 'none', cursor: 'pointer', fontFamily: 'var(--font)', padding: '7px 14px', borderRadius: 999, fontSize: 12.5, fontWeight: 700, background: item.visibility === 'family' ? 'rgba(62,123,250,0.10)' : '#EEF0F4', color: item.visibility === 'family' ? '#2A5BD0' : '#5A6479', opacity: switching ? 0.6 : 1 }}>
            <Icon name="users" size={15} stroke={2.2} />
            {item.visibility === 'family' ? 'Partagé en famille · Passer en perso' : 'Perso · Partager en famille'}
          </button>
        ) : item.visibility === 'family' && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '7px 14px', borderRadius: 999, fontSize: 12.5, fontWeight: 700, background: 'rgba(62,123,250,0.10)', color: '#2A5BD0' }}>
            <Icon name="users" size={15} stroke={2.2} /> Partagé par la famille
          </div>
        )}
      </div>

      {/* barcode */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '0 30px' }}>
        <div style={{ width: '100%', maxWidth: square ? 230 : '100%' }}>
          <Barcode code={item.code} format={item.format} scale={4} height={is2d(item.format) ? undefined : 34} />
        </div>
        <div className="num" style={{ marginTop: 22, color: '#11151F', fontSize: 18, fontWeight: 600, letterSpacing: '0.10em', textAlign: 'center', overflowWrap: 'anywhere' }}>{item.code}</div>
        <div style={{ marginTop: 8, fontSize: 11.5, fontWeight: 700, color: '#9AA3B5', letterSpacing: '0.08em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{fmtLabel[item.format]}</div>
        {'montantRestant' in item && item.fichierNom && (
          <button onClick={() => telecharger(item.fichierNom!)} style={{ marginTop: 14, display: 'inline-flex', alignItems: 'center', gap: 7, border: 'none', cursor: 'pointer', fontFamily: 'var(--font)', padding: '7px 14px', borderRadius: 999, fontSize: 12.5, fontWeight: 700, background: '#EEF0F4', color: '#11151F' }}>
            <Icon name="arrowup" size={15} stroke={2.4} style={{ transform: 'rotate(180deg)' }} /> Télécharger le PDF d'origine
          </button>
        )}
        {'montantRestant' in item && (item.pin || item.numero || item.expiration) && (
          <div style={{ marginTop: 16, display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            {item.pin && <InfoPill k="PIN" v={item.pin} />}
            {item.numero && <InfoPill k="N°" v={item.numero} />}
            {item.expiration && (
              <InfoPill
                k={item.expiration < new Date().toISOString().slice(0, 10) ? 'Expirée le' : 'Expire le'}
                v={new Date(item.expiration + 'T00:00:00').toLocaleDateString('fr-FR')}
                warn={item.expiration < new Date().toISOString().slice(0, 10)}
              />
            )}
          </div>
        )}
        {'typeValeur' in item && (
          <div style={{ marginTop: 18, padding: '9px 16px', background: 'rgba(62,123,250,0.10)', color: '#2A5BD0', borderRadius: 12, fontWeight: 700, fontFamily: 'var(--font-display)' }}>
            {valeurTxt(item)} · {item.label}
          </div>
        )}
      </div>

      {/* action */}
      <div style={{ padding: '0 22px calc(34px + env(safe-area-inset-bottom))' }}>
        {'montantRestant' in item && item.montantRestant <= 0 ? (
          <button onClick={archive} style={{ width: '100%', border: 'none', cursor: 'pointer', borderRadius: 'var(--r)', padding: '16px', fontFamily: 'var(--font)', fontWeight: 700, fontSize: 16, background: '#11151F', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9 }}>
            <Icon name="archive" size={20} /> Solde épuisé · Archiver la carte
          </button>
        ) : 'montantRestant' in item ? (
          <button onClick={() => setShowUse(true)} style={{ width: '100%', border: 'none', cursor: 'pointer', borderRadius: 'var(--r)', padding: '16px', fontFamily: 'var(--font)', fontWeight: 700, fontSize: 16, background: '#11151F', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9 }}>
            <Icon name="check" size={20} stroke={2.4} /> Marquer une utilisation
          </button>
        ) : (
          <div style={{ textAlign: 'center', fontSize: 13.5, fontWeight: 600, color: '#9AA3B5', paddingBottom: 8 }}>
            Présentez ce code en caisse 👆
          </div>
        )}
      </div>

      {/* use modal */}
      {showUse && 'montantRestant' in item && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 90, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', background: 'rgba(5,7,12,0.55)', backdropFilter: 'blur(3px)' }} onClick={() => setShowUse(false)}>
          <div onClick={ev => ev.stopPropagation()} style={{ background: 'var(--surface)', borderRadius: '26px 26px 0 0', padding: '10px 22px calc(30px + env(safe-area-inset-bottom))', boxShadow: 'inset 0 1px 0 var(--border-strong)', animation: 'rise 0.3s var(--ease) both', color: 'var(--text)' }}>
            <div style={{ width: 40, height: 5, borderRadius: 99, background: 'var(--surface-3)', margin: '0 auto 18px' }} />
            <div className="h2" style={{ fontSize: 20, marginBottom: 4 }}>Marquer une utilisation</div>
            <div className="dim" style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 18 }}>Solde restant : {euro(item.montantRestant)}</div>
            <label className="label">Montant dépensé</label>
            <div style={{ position: 'relative', marginBottom: 14 }}>
              <input className="field num" type="number" autoFocus placeholder="0" value={montant} onChange={ev => setMontant(ev.target.value)} style={{ fontSize: 22, fontWeight: 700, paddingRight: 44 }} />
              <span className="num" style={{ position: 'absolute', right: 18, top: 16, fontSize: 20, fontWeight: 700, color: 'var(--dim)' }}>€</span>
            </div>
            <label className="label">Note (optionnel)</label>
            <input className="field" placeholder="Ex : Parfum…" value={note} onChange={ev => setNote(ev.target.value)} style={{ marginBottom: 20 }} />
            <button className="btn btn-primary" onClick={confirmUse}>
              Valider la dépense
            </button>
          </div>
        </div>
      )}

      {/* empty card prompt */}
      {showEmpty && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 90, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', background: 'rgba(5,7,12,0.55)', backdropFilter: 'blur(3px)' }} onClick={() => setShowEmpty(false)}>
          <div role="dialog" aria-label="Carte épuisée" onClick={ev => ev.stopPropagation()} style={{ background: 'var(--surface)', borderRadius: '26px 26px 0 0', padding: '10px 22px calc(30px + env(safe-area-inset-bottom))', boxShadow: 'inset 0 1px 0 var(--border-strong)', animation: 'rise 0.3s var(--ease) both', color: 'var(--text)' }}>
            <div style={{ width: 40, height: 5, borderRadius: 99, background: 'var(--surface-3)', margin: '0 auto 18px' }} />
            <div className="h2" style={{ fontSize: 20, marginBottom: 4 }}>Carte épuisée</div>
            <div className="dim" style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 20 }}>
              Le solde est à {euro(0)}. Tu veux l'archiver ? Tu pourras la restaurer depuis les Archives.
            </div>
            <button className="btn btn-primary" onClick={archive} style={{ marginBottom: 10 }}>
              Archiver la carte
            </button>
            <button className="btn btn-ghost" onClick={() => { setShowEmpty(false); flash('Utilisation enregistrée'); navigate(-1) }}>
              Garder la carte
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function InfoPill({ k, v, warn = false }: { k: string; v: string; warn?: boolean }) {
  return (
    <div style={{ padding: '7px 12px', borderRadius: 10, background: warn ? '#FDECEC' : '#EEF0F4', color: warn ? '#C03A3A' : '#11151F', fontSize: 13, fontWeight: 700 }}>
      <span style={{ color: warn ? '#C03A3A' : '#8A93A6', marginRight: 6 }}>{k}</span>
      <span className="num" style={{ letterSpacing: '0.04em' }}>{v}</span>
    </div>
  )
}
