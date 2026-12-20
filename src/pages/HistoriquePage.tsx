import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { useToast } from '../hooks/useToast'
import { LogoTile } from '../components/LogoTile'
import { supabase } from '../lib/supabase'
import { euro, type CarteCadeauDisplay, type EnseigneDisplay } from '../lib/ui'
import { toCarteDisplay, toEnseigneDisplay } from '../lib/display'
import type { CarteCadeau, Enseigne, Utilisation } from '../lib/types'

type Sheet = { mode: 'depense' | 'solde'; use?: Utilisation }

export function HistoriquePage() {
  const { carteId = '' } = useParams<{ carteId: string }>()
  const navigate = useNavigate()
  const flash = useToast()

  const [carte, setCarte] = useState<CarteCadeauDisplay | null>(null)
  const [e, setE] = useState<EnseigneDisplay | null>(null)
  const [uses, setUses] = useState<Utilisation[]>([])
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [valeur, setValeur] = useState('')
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

  const openAdd = (mode: 'depense' | 'solde') => {
    setValeur('')
    setDate(today)
    setNote('')
    setSheet({ mode })
  }

  const openEdit = (u: Utilisation) => {
    setValeur(String(Number(u.montant)))
    setDate(u.date)
    setNote(u.note ?? '')
    setSheet({ mode: 'depense', use: u })
  }

  const refresh = async () => {
    const [c, u] = await load()
    if (c.data) setCarte(toCarteDisplay(c.data as CarteCadeau))
    setUses((u.data ?? []) as Utilisation[])
  }

  // Solde disponible pour la ligne en cours : on rend le montant de la ligne éditée
  const dispo = sheet?.use ? carte.montantRestant + Number(sheet.use.montant) : carte.montantRestant
  const saisie = parseFloat(valeur.replace(',', '.'))
  const montantLigne = sheet?.mode === 'solde'
    ? (saisie >= 0 ? Math.round((dispo - saisie) * 100) / 100 : NaN)
    : saisie

  const save = async () => {
    if (!sheet) return
    if (!(saisie >= 0) || (sheet.mode === 'depense' && !(saisie > 0))) { flash(sheet.mode === 'solde' ? 'Saisis le nouveau solde' : 'Saisis le montant dépensé'); return }
    if (sheet.mode === 'solde' && !(montantLigne > 0)) { flash('Le nouveau solde doit être inférieur au solde actuel'); return }
    if (montantLigne > dispo) { flash('Montant supérieur au solde'); return }
    setSaving(true)
    const fields = { montant: montantLigne, note: note.trim() || null, date: date || today }
    const { error } = sheet.use
      ? await supabase.from('utilisations').update(fields).eq('id', sheet.use.id)
      : await supabase.from('utilisations').insert({ carte_id: carte.id, ...fields })
    if (error) { setSaving(false); flash(error.message); return }
    await refresh()
    setSaving(false)
    setSheet(null)
    flash(sheet.use ? 'Ligne modifiée' : 'Ligne ajoutée')
  }

  const remove = async () => {
    if (!sheet?.use) return
    setSaving(true)
    const { error } = await supabase.from('utilisations').delete().eq('id', sheet.use.id)
    if (error) { setSaving(false); flash(error.message); return }
    await refresh()
    setSaving(false)
    setSheet(null)
    flash('Ligne supprimée')
  }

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
                <button className="chip" onClick={() => openAdd('solde')}>Modifier</button>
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
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div className="eyebrow">{uses.length} utilisation{uses.length > 1 ? 's' : ''}</div>
            {carte.montantRestant > 0 && (
              <button className="chip" onClick={() => openAdd('depense')}><Icon name="plus" size={14} stroke={2.4} /> Ajouter</button>
            )}
          </div>
          {uses.length > 0 ? (
            <div className="card" style={{ overflow: 'hidden' }}>
              {uses.map(u => (
                <button key={u.id} className="row" onClick={() => openEdit(u)} aria-label="Modifier la ligne">
                  <div style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--surface-3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon name="wallet" size={20} color="var(--muted)" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{u.note || 'Dépense'}</div>
                    <div className="dim" style={{ fontSize: 12.5, fontWeight: 600 }}>{new Date(u.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                  </div>
                  <span className="num" style={{ fontSize: 17, fontWeight: 700, color: 'var(--danger)' }}>−{euro(Number(u.montant))}</span>
                </button>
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

      {sheet && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 90, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', background: 'rgba(5,7,12,0.55)', backdropFilter: 'blur(3px)' }} onClick={() => setSheet(null)}>
          <div role="dialog" aria-label={sheet.use ? 'Modifier la ligne' : 'Ajouter une ligne'} onClick={ev => ev.stopPropagation()} style={{ background: 'var(--surface)', borderRadius: '26px 26px 0 0', padding: '10px 22px calc(30px + env(safe-area-inset-bottom))', boxShadow: 'inset 0 1px 0 var(--border-strong)', animation: 'rise 0.3s var(--ease) both' }}>
            <div style={{ width: 40, height: 5, borderRadius: 99, background: 'var(--surface-3)', margin: '0 auto 18px' }} />
            <div className="h2" style={{ fontSize: 20, marginBottom: 4 }}>{sheet.use ? 'Modifier la ligne' : 'Ajouter une dépense'}</div>
            <div className="dim" style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 14 }}>Solde disponible : {euro(dispo)}</div>
            {!sheet.use && (
              <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                <button className={'chip' + (sheet.mode === 'depense' ? ' on' : '')} onClick={() => { setSheet({ mode: 'depense' }); setValeur('') }}>Montant dépensé</button>
                <button className={'chip' + (sheet.mode === 'solde' ? ' on' : '')} onClick={() => { setSheet({ mode: 'solde' }); setValeur('') }}>Nouveau solde</button>
              </div>
            )}
            <label className="label">{sheet.mode === 'solde' ? 'Nouveau solde restant' : 'Montant dépensé'}</label>
            <div style={{ position: 'relative', marginBottom: 6 }}>
              <input className="field num" type="number" inputMode="decimal" autoFocus placeholder="0" value={valeur} onChange={ev => setValeur(ev.target.value)} style={{ fontSize: 22, fontWeight: 700, paddingRight: 44 }} />
              <span className="num" style={{ position: 'absolute', right: 18, top: 16, fontSize: 20, fontWeight: 700, color: 'var(--dim)' }}>€</span>
            </div>
            <div className="dim" style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 14, minHeight: 17 }}>
              {sheet.mode === 'solde'
                ? montantLigne > 0 && <>Dépense enregistrée : {euro(montantLigne)}</>
                : saisie > 0 && saisie <= dispo && <>Solde après : {euro(Math.round((dispo - saisie) * 100) / 100)}</>}
            </div>
            <label className="label">Date de la dépense</label>
            <input className="field" type="date" max={today} value={date} onChange={ev => setDate(ev.target.value)} style={{ marginBottom: 14 }} />
            <label className="label">Note (optionnel)</label>
            <input className="field" placeholder="Ex : Parfum…" value={note} onChange={ev => setNote(ev.target.value)} style={{ marginBottom: 20 }} />
            <button className="btn btn-primary" onClick={save} disabled={saving}>
              Enregistrer
            </button>
            {sheet.use && (
              <button className="btn btn-ghost" onClick={remove} disabled={saving} style={{ marginTop: 10, color: 'var(--danger)' }}>
                Supprimer la ligne
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
