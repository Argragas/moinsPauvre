import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { LogoTile } from '../components/LogoTile'
import { Barcode } from '../components/Barcode'
import { useToast } from '../hooks/useToast'
import { useEnseignes } from '../hooks/useEnseignes'
import { useCartes } from '../hooks/useCartes'
import { useCodes } from '../hooks/useCodes'
import { useFamille } from '../hooks/useFamille'
import { fmtLabel } from '../lib/mockData'
import { toEnseigneDisplay } from '../lib/display'
import { isValidBarcode } from '../lib/barcode'
import type { BarcodeFormat, TypeValeur, Visibility } from '../lib/types'

const FORMATS: BarcodeFormat[] = ['EAN13', 'CODE128', 'QR', 'AZTEC']

export function AjoutPage() {
  const navigate = useNavigate()
  const flash = useToast()
  const [params] = useSearchParams()
  const presetNom = params.get('nouvelle') ?? ''
  const [type, setType] = useState<'carte' | 'code'>('carte')
  const { enseignes, addEnseigne } = useEnseignes()
  const [picked, setPicked] = useState<string | null>(params.get('enseigne'))
  const [newNom, setNewNom] = useState(presetNom)
  const [creating, setCreating] = useState(!!presetNom)
  const [code, setCode] = useState('')
  const [label, setLabel] = useState('')
  const [format, setFormat] = useState<BarcodeFormat>('CODE128')
  const [montant, setMontant] = useState('')
  const [valeur, setValeur] = useState('')
  const [typeValeur, setTypeValeur] = useState<TypeValeur>('pct')
  const [vis, setVis] = useState<Visibility>('personal')
  const [saving, setSaving] = useState(false)
  const enseigne = creating ? null : picked ?? enseignes[0]?.id ?? null
  const { addCarte } = useCartes(enseigne ?? '')
  const { addCode } = useCodes(enseigne ?? '')
  const { famille } = useFamille()

  const preview = code || (format === 'QR' || format === 'AZTEC' ? 'https://moinspauvre.app' : 'MOINSPAUVRE')

  const handleSave = async () => {
    if (!code.trim()) { flash('Saisis le code'); return }
    if (!isValidBarcode(code.trim(), format)) { flash(`Code invalide pour le format ${fmtLabel[format]}`); return }
    if (type === 'carte' && !(parseFloat(montant) > 0)) { flash('Saisis le montant de la carte'); return }
    if (vis === 'family' && !famille) { flash("Rejoins d'abord une famille"); return }
    setSaving(true)
    let enseigneId = enseigne
    if (!enseigneId) {
      if (!newNom.trim()) { setSaving(false); flash("Choisis ou crée l'enseigne"); return }
      const { data, error } = await addEnseigne(newNom.trim())
      if (error || !data) { setSaving(false); flash(error?.message ?? 'Erreur'); return }
      enseigneId = data.id as string
    }
    const famille_id = vis === 'family' ? famille?.id ?? null : null
    const { error } = type === 'carte'
      ? await addCarte({ enseigne_id: enseigneId, label: label.trim(), code: code.trim(), format_barcode: format, montant_initial: parseFloat(montant), visibility: vis, famille_id })
      : await addCode({ enseigne_id: enseigneId, label: label.trim() || null, code: code.trim(), format_barcode: format, valeur: valeur ? parseFloat(valeur) : null, type_valeur: valeur ? typeValeur : null, visibility: vis, famille_id })
    setSaving(false)
    if (error) { flash(error.message); return }
    flash('Enregistré !')
    navigate(`/enseigne/${enseigneId}`, { replace: true })
  }

  return (
    <div className="screen scr-enter">
      <div className="scroll" style={{ paddingBottom: 120 }}>
        <div className="topbar">
          <div className="head" style={{ paddingTop: 4, paddingBottom: 8, justifyContent: 'space-between' }}>
            <button className="iconbtn" onClick={() => navigate(-1)}><Icon name="close" size={22} /></button>
            <div className="h2" style={{ fontSize: 18 }}>Nouvel ajout</div>
            <div style={{ width: 42 }} />
          </div>
        </div>

        <div className="pad" style={{ display: 'flex', flexDirection: 'column', gap: 20, marginTop: 6 }}>
          {/* live preview */}
          <div style={{ background: '#FBFBFD', borderRadius: 'var(--r-lg)', padding: '22px 18px 18px', textAlign: 'center', boxShadow: 'inset 0 0 0 1px var(--border)' }}>
            <Barcode code={preview} format={format} scale={3} height={22} />
            <div className="num" style={{ marginTop: 12, color: '#11151F', fontSize: 15, fontWeight: 600, letterSpacing: '0.04em', overflowWrap: 'anywhere' }}>{preview}</div>
            <div style={{ marginTop: 6, fontSize: 11.5, fontWeight: 700, color: '#9AA3B5', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{fmtLabel[format]} · Aperçu</div>
          </div>

          {/* type */}
          <div className="seg">
            <button className={type === 'carte' ? 'on' : ''} onClick={() => setType('carte')}>🎁 Carte cadeau</button>
            <button className={type === 'code' ? 'on' : ''} onClick={() => setType('code')}>🏷️ Code promo</button>
          </div>

          {/* enseigne */}
          <div>
            <label className="label">Enseigne</label>
            <div style={{ display: 'flex', gap: 9, overflowX: 'auto', paddingBottom: 4, margin: '0 -2px' }}>
              {enseignes.map(row => {
                const en = toEnseigneDisplay(row)
                const on = enseigne === en.id
                return (
                  <button key={en.id} onClick={() => { setPicked(en.id); setCreating(false) }} title={en.nom} style={{
                    border: 'none', background: 'none', cursor: 'pointer', padding: 2, flexShrink: 0,
                    borderRadius: 16, boxShadow: on ? '0 0 0 2.5px var(--accent)' : 'none',
                    transition: 'box-shadow 0.18s', opacity: on ? 1 : 0.6,
                  }}>
                    <LogoTile enseigne={en} size={46} />
                  </button>
                )
              })}
              <button onClick={() => setCreating(true)} aria-label="Nouvelle enseigne" style={{
                border: 'none', cursor: 'pointer', flexShrink: 0, width: 50, height: 50, borderRadius: 16,
                background: 'var(--surface-2)', color: 'var(--text)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: creating ? '0 0 0 2.5px var(--accent)' : 'none',
              }}>
                <Icon name="plus" size={20} />
              </button>
            </div>
            {creating && (
              <input className="field rise" style={{ marginTop: 10 }} autoFocus placeholder="Nom de la nouvelle enseigne" value={newNom} onChange={e => setNewNom(e.target.value)} />
            )}
            {!creating && enseigne && (
              <div className="dim" style={{ fontSize: 13, fontWeight: 600, marginTop: 6 }}>{enseignes.find(x => x.id === enseigne)?.nom}</div>
            )}
          </div>

          {/* libellé */}
          <div>
            <label className="label">{type === 'carte' ? 'Nom de la carte' : 'Description'}</label>
            <input className="field" placeholder={type === 'carte' ? 'Ex : Cadeau anniversaire' : 'Ex : −20% dès 60€'} value={label} onChange={e => setLabel(e.target.value)} />
          </div>

          {/* code */}
          <div>
            <label className="label">Code</label>
            <input className="field num" placeholder="Saisir ou coller le code…" value={code} onChange={e => setCode(e.target.value)} style={{ letterSpacing: '0.03em' }} />
          </div>

          {/* format */}
          <div>
            <label className="label">Format du code-barres</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {FORMATS.map(f => (
                <button key={f} className={'chip' + (format === f ? ' on' : '')} onClick={() => setFormat(f)}>{fmtLabel[f]}</button>
              ))}
            </div>
          </div>

          {/* montant (carte) */}
          {type === 'carte' && (
            <div className="rise">
              <label className="label">Montant initial</label>
              <div style={{ position: 'relative' }}>
                <input className="field num" type="number" placeholder="0" value={montant} onChange={e => setMontant(e.target.value)} style={{ fontSize: 22, fontWeight: 700, paddingRight: 44 }} />
                <span className="num" style={{ position: 'absolute', right: 18, top: 16, fontSize: 20, fontWeight: 700, color: 'var(--dim)' }}>€</span>
              </div>
            </div>
          )}

          {/* valeur (code) */}
          {type === 'code' && (
            <div className="rise">
              <label className="label">Réduction</label>
              <div style={{ display: 'flex', gap: 10 }}>
                <input className="field num" type="number" placeholder="0" value={valeur} onChange={e => setValeur(e.target.value)} style={{ flex: 1, fontSize: 22, fontWeight: 700 }} />
                <div className="seg" style={{ width: 130 }}>
                  <button className={typeValeur === 'pct' ? 'on' : ''} onClick={() => setTypeValeur('pct')}>%</button>
                  <button className={typeValeur === 'eur' ? 'on' : ''} onClick={() => setTypeValeur('eur')}>€</button>
                </div>
              </div>
            </div>
          )}

          {/* visibilité */}
          <div>
            <label className="label">Visibilité</label>
            <div className="seg">
              <button className={vis === 'personal' ? 'on' : ''} onClick={() => setVis('personal')}>🔒 Personnel</button>
              <button className={vis === 'family' ? 'on' : ''} onClick={() => setVis('family')}>👨‍👩‍👧 Famille</button>
            </div>
          </div>
        </div>
      </div>

      {/* save bar */}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '14px var(--pad) 30px', background: 'linear-gradient(0deg, var(--bg) 55%, rgba(9,12,19,0))' }}>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          <Icon name="check" size={20} stroke={2.6} /> Enregistrer {type === 'carte' ? 'la carte' : 'le code'}
        </button>
      </div>
    </div>
  )
}
