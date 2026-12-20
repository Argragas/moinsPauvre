import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { useToast } from '../hooks/useToast'
import { LogoTile } from '../components/LogoTile'
import { supabase } from '../lib/supabase'
import { euro, type CarteCadeauDisplay, type EnseigneDisplay } from '../lib/ui'
import { toCarteDisplay, toEnseigneDisplay } from '../lib/display'
import type { CarteCadeau, Enseigne, Utilisation } from '../lib/types'

export function HistoriquePage() {
  const { carteId = '' } = useParams<{ carteId: string }>()
  const navigate = useNavigate()
  const flash = useToast()

  const [carte, setCarte] = useState<CarteCadeauDisplay | null>(null)
  const [e, setE] = useState<EnseigneDisplay | null>(null)
  const [uses, setUses] = useState<Utilisation[]>([])
  const [showEdit, setShowEdit] = useState(false)
  const [solde, setSolde] = useState('')
  const [date, setDate] = useState('')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => Promise.all([
    supabase.from('cartes_cadeaux').select('*, enseignes(*)').eq('id', carteId).single(),
    supabase.from('utilisations').select('*').eq('carte_id', carteId).order('date', { ascending: false }).order('created_at', { ascending: false }),
  ]), [carteId])

  useEffect(() => {
    let active = true
    load().then(([c, u]) => {
      if (!active) return
      if (!c.data) { navigate('/', { replace: true }); return }
      const row = c.data as CarteCadeau & { enseignes: Enseigne | null }
      setCarte(toCarteDisplay(row))
      setE(row.enseignes ? toEnseigneDisplay(row.enseignes) : null)
      setUses((u.data ?? []) as Utilisation[])
    })
    return () => { active = false }
  }, [load, navigate])

  if (!carte) return <div className="screen" />

  const today = new Date().toISOString().slice(0, 10)

  const openEdit = () => {
    setSolde('')
    setDate(today)
    setNote('')
    setShowEdit(true)
  }

  const saveSolde = async () => {
    const nouveau = parseFloat(solde.replace(',', '.'))
    if (!(nouveau >= 0)) { flash('Saisis le nouveau solde'); return }
    const depense = Math.round((carte.montantRestant - nouveau) * 100) / 100
    if (depense <= 0) { flash('Le nouveau solde doit être inférieur au solde actuel'); return }
    setSaving(true)
    const { error } = await supabase.from('utilisations').insert({
      carte_id: carte.id,
      montant: depense,
      note: note.trim() || null,
      date: date || today,
    })
    if (error) { setSaving(false); flash(error.message); return }
    const [c, u] = await load()
    setSaving(false)
    if (c.data) setCarte(toCarteDisplay(c.data as CarteCadeau))
    setUses((u.data ?? []) as Utilisation[])
    setShowEdit(false)
    flash(nouveau === 0 ? 'Solde à 0 €, carte épuisée' : 'Solde mis à jour')
  }

  const nouveauNum = parseFloat(solde.replace(',', '.'))
  const apercu = nouveauNum >= 0 ? Math.round((carte.montantRestant - nouveauNum) * 100) / 100 : null

  const pct = carte.montantInitial ? (carte.montantRestant / carte.montantInitial) * 100 : 0
  const depense = carte.montantInitial - carte.montantRestant

  return (
    <div className="screen scr-enter">
      <div className="scroll" style={{ paddingBottom: 30 }}>
        <div className="topbar">
          <div className="head" style={{ paddingTop: 4, paddingBottom: 8 }}>
            <button className="iconbtn" onClick={() => navigate(-1)}><Icon name="back" size={22} /></button>
            <div className="h2" style={{ fontSize: 18, flex: 1 }}>Historique</div>
          </div>
        </div>

        {/* summary card */}
        <div className="pad">
          <div className="card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
              {e && <LogoTile enseigne={e} size={44} />}
              <div>
                <div style={{ fontWeight: 700, fontSize: 16 }}>{carte.label}</div>
                <div className="dim" style={{ fontSize: 12.5, fontWeight: 600 }}>{e?.nom}</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 18 }}>
              <span className="num" style={{ fontSize: 36, fontWeight: 700 }}>{euro(carte.montantRestant)}</span>
              <span className="dim" style={{ fontSize: 15, fontWeight: 600, flex: 1 }}>restants</span>
              {carte.montantRestant > 0 && (
                <button className="chip" onClick={openEdit}>Modifier</button>
              )}
            </div>
            <div className="bar" style={{ marginTop: 12, height: 9 }}><i style={{ width: Math.max(4, pct) + '%' }} /></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: 12.5, fontWeight: 700 }}>
              <span className="dim">Dépensé {euro(depense)}</span>
              <span className="dim">Initial {euro(carte.montantInitial)}</span>
            </div>
          </div>
        </div>

        {/* uses */}
        <div className="pad" style={{ marginTop: 24 }}>
          <div className="eyebrow" style={{ marginBottom: 12 }}>{uses.length} utilisation{uses.length > 1 ? 's' : ''}</div>
          {uses.length > 0 ? (
            <div className="card" style={{ overflow: 'hidden' }}>
              {uses.map(u => (
                <div key={u.id} className="row" style={{ cursor: 'default' }}>
                  <div style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--surface-3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon name="wallet" size={20} color="var(--muted)" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{u.note || 'Dépense'}</div>
                    <div className="dim" style={{ fontSize: 12.5, fontWeight: 600 }}>{new Date(u.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                  </div>
                  <span className="num" style={{ fontSize: 17, fontWeight: 700, color: 'var(--danger)' }}>−{euro(Number(u.montant))}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="card" style={{ padding: '30px 20px', textAlign: 'center' }}>
              <div className="muted" style={{ fontWeight: 600, fontSize: 14 }}>Carte intacte. Pas encore touché 🤑</div>
            </div>
          )}
        </div>
      </div>

      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '14px var(--pad) 30px', background: 'linear-gradient(0deg, var(--bg) 55%, rgba(9,12,19,0))' }}>
        <button className="btn btn-primary" onClick={() => navigate(`/barcode/carte/${carte.id}`)}>
          <Icon name="qr" size={20} /> Afficher le code
        </button>
      </div>

      {showEdit && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 90, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', background: 'rgba(5,7,12,0.55)', backdropFilter: 'blur(3px)' }} onClick={() => setShowEdit(false)}>
          <div role="dialog" aria-label="Modifier le solde" onClick={ev => ev.stopPropagation()} style={{ background: 'var(--surface)', borderRadius: '26px 26px 0 0', padding: '10px 22px calc(30px + env(safe-area-inset-bottom))', boxShadow: 'inset 0 1px 0 var(--border-strong)', animation: 'rise 0.3s var(--ease) both' }}>
            <div style={{ width: 40, height: 5, borderRadius: 99, background: 'var(--surface-3)', margin: '0 auto 18px' }} />
            <div className="h2" style={{ fontSize: 20, marginBottom: 4 }}>Modifier le solde</div>
            <div className="dim" style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 18 }}>Solde actuel : {euro(carte.montantRestant)}</div>
            <label className="label">Nouveau solde restant</label>
            <div style={{ position: 'relative', marginBottom: 6 }}>
              <input className="field num" type="number" inputMode="decimal" autoFocus placeholder="0" value={solde} onChange={ev => setSolde(ev.target.value)} style={{ fontSize: 22, fontWeight: 700, paddingRight: 44 }} />
              <span className="num" style={{ position: 'absolute', right: 18, top: 16, fontSize: 20, fontWeight: 700, color: 'var(--dim)' }}>€</span>
            </div>
            <div className="dim" style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 14, minHeight: 17 }}>
              {apercu !== null && apercu > 0 && <>Dépense enregistrée : {euro(apercu)}</>}
            </div>
            <label className="label">Date de la dépense</label>
            <input className="field" type="date" max={today} value={date} onChange={ev => setDate(ev.target.value)} style={{ marginBottom: 14 }} />
            <label className="label">Note (optionnel)</label>
            <input className="field" placeholder="Ex : Parfum…" value={note} onChange={ev => setNote(ev.target.value)} style={{ marginBottom: 20 }} />
            <button className="btn btn-primary" onClick={saveSolde} disabled={saving}>
              Enregistrer
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
