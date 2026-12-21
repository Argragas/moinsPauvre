import { useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { EnseignePicker } from '../components/EnseignePicker'
import { Barcode } from '../components/Barcode'
import { ScanSheet, type ScanResult } from '../components/ScanSheet'
import { useToast } from '../hooks/useToast'
import { useEnseigneFormat, useEnseignes } from '../hooks/useEnseignes'
import { joindreFichier, useCartes } from '../hooks/useCartes'
import { useCodes } from '../hooks/useCodes'
import { useFamille } from '../hooks/useFamille'
import { fmtLabel } from '../lib/ui'
import { is2d, isValidBarcode } from '../lib/barcode'
import { normalize, rememberEnseigne } from '../lib/search'
import type { ImportedCard } from '../lib/giftcardParse'
import type { BarcodeFormat, TypeValeur, Visibility } from '../lib/types'

const FORMATS: BarcodeFormat[] = ['CODE128', 'EAN13', 'QR', 'EAN8', 'UPCA', 'CODE39', 'CODE93', 'ITF', 'CODABAR', 'AZTEC', 'DATAMATRIX', 'PDF417']

export function AjoutPage() {
  const navigate = useNavigate()
  const flash = useToast()
  const [params] = useSearchParams()
  const presetNom = params.get('nouvelle') ?? ''
  const [type, setType] = useState<'carte' | 'code'>('carte')
  const { enseignes, stats, addEnseigne } = useEnseignes()
  const [picked, setPicked] = useState<string | null>(params.get('enseigne'))
  const [newNom, setNewNom] = useState<string | null>(presetNom.trim() || null)
  const [code, setCode] = useState('')
  const [label, setLabel] = useState('')
  // null tant que le format n'est ni lu (scan, PDF) ni choisi : on prend alors celui de l'enseigne.
  const [chosenFormat, setFormat] = useState<BarcodeFormat | null>(null)
  const [montant, setMontant] = useState('')
  const [valeur, setValeur] = useState('')
  const [typeValeur, setTypeValeur] = useState<TypeValeur>('pct')
  const [pin, setPin] = useState('')
  const [numero, setNumero] = useState('')
  const [expiration, setExpiration] = useState('')
  const [vis, setVis] = useState<Visibility>('personal')
  const [saving, setSaving] = useState(false)
  const [imported, setImported] = useState<ImportedCard[]>([])
  const [importIdx, setImportIdx] = useState(0)
  const [importing, setImporting] = useState(false)
  const [importFile, setImportFile] = useState<File | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [scanning, setScanning] = useState(false)
  const enseigne = newNom ? null : picked
  const { addCarte } = useCartes(enseigne ?? '')
  const { addCode } = useCodes(enseigne ?? '')
  const { famille } = useFamille()
  const enseigneFormat = useEnseigneFormat(enseigne)
  const format = chosenFormat ?? enseigneFormat ?? 'CODE128'

  const fillFrom = (c: ImportedCard, known: { id: string; nom: string }[] = enseignes) => {
    setType('carte')
    setCode(c.code)
    setFormat(c.format)
    setMontant(c.montant != null ? String(c.montant) : '')
    setPin(c.pin ?? '')
    setNumero(c.numero ?? '')
    setExpiration(c.expiration ?? '')
    if (c.enseigneNom) {
      const match = known.find(e => normalize(e.nom) === normalize(c.enseigneNom!))
      if (match) { setPicked(match.id); setNewNom(null) } else { setNewNom(c.enseigneNom); setPicked(null) }
    }
  }

  const handleImport = async (file: File | undefined) => {
    if (!file) return
    setImporting(true)
    try {
      const { importGiftcardPdf } = await import('../lib/pdfImport')
      const cards = await importGiftcardPdf(file, enseignes.map(e => e.nom))
      if (cards.length === 0) { flash('Aucune carte trouvée dans ce PDF'); return }
      setImported(cards)
      setImportFile(file)
      setImportIdx(0)
      fillFrom(cards[0])
      flash(cards.length > 1 ? `${cards.length} cartes trouvées · vérifie avant d'enregistrer` : "Vérifie les infos avant d'enregistrer")
    } catch {
      flash('Impossible de lire ce PDF')
    } finally {
      setImporting(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const handleScan = (r: ScanResult) => {
    setScanning(false)
    setCode(r.code)
    setFormat(r.format)
    flash('Code scanné · complète les infos manquantes')
  }

  const preview = code || (is2d(format) ? 'https://moinspauvre.app' : 'MOINSPAUVRE')

  const handleSave = async () => {
    if (!code.trim()) { flash('Saisis le code'); return }
    if (!isValidBarcode(code.trim(), format)) { flash(`Code invalide pour le format ${fmtLabel[format]}`); return }
    if (type === 'carte' && !(parseFloat(montant) > 0)) { flash('Saisis le montant de la carte'); return }
    if (vis === 'family' && !famille) { flash("Rejoins d'abord une famille"); return }
    setSaving(true)
    let enseigneId = enseigne
    if (!enseigneId) {
      if (!newNom) { setSaving(false); flash("Choisis ou crée l'enseigne"); return }
      const { data, error } = await addEnseigne(newNom)
      if (error || !data) { setSaving(false); flash(error?.message ?? 'Erreur'); return }
      enseigneId = data.id as string
    }
    const famille_id = vis === 'family' ? famille?.id ?? null : null
    const { data, error } = type === 'carte'
      ? await addCarte({ enseigne_id: enseigneId, label: label.trim(), code: code.trim(), format_barcode: format, montant_initial: parseFloat(montant), pin: pin.trim() || null, numero: numero.trim() || null, date_expiration: expiration || null, visibility: vis, famille_id })
      : await addCode({ enseigne_id: enseigneId, label: label.trim() || null, code: code.trim(), format_barcode: format, valeur: valeur ? parseFloat(valeur) : null, type_valeur: valeur ? typeValeur : null, visibility: vis, famille_id })
    if (!error && type === 'carte' && importFile && data) {
      const { error: fErr } = await joindreFichier(data.id as string, importFile)
      if (fErr) flash("Carte enregistrée, mais le PDF d'origine n'a pas pu être joint")
    }
    setSaving(false)
    if (error) { flash(error.message); return }
    rememberEnseigne(enseigneId)
    if (type === 'carte' && imported.length > 1) {
      const rest = imported.filter((_, i) => i !== importIdx)
      setImported(rest)
      setImportIdx(0)
      fillFrom(rest[0], [...enseignes, { id: enseigneId, nom: newNom ?? '' }])
      setLabel('')
      flash(`Enregistré ! Plus que ${rest.length} carte${rest.length > 1 ? 's' : ''} à vérifier`)
      return
    }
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
            <div style={{ marginTop: 6, fontSize: 11.5, fontWeight: 700, color: '#9AA3B5', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{fmtLabel[format]} · {chosenFormat || !enseigneFormat ? 'Aperçu' : "Format de l'enseigne"}</div>
          </div>

          {/* scan / import PDF */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button className="btn btn-ghost" onClick={() => setScanning(true)}>
              <Icon name="qr" size={19} stroke={2.2} /> Scanner le code-barres
            </button>
            <input ref={fileRef} type="file" accept="application/pdf,.pdf" hidden onChange={e => handleImport(e.target.files?.[0])} />
            <button className="btn btn-ghost" onClick={() => fileRef.current?.click()} disabled={importing}>
              <Icon name="arrowup" size={19} stroke={2.4} /> {importing ? 'Lecture du PDF…' : 'Importer une carte (PDF)'}
            </button>
            <div className="dim" style={{ fontSize: 12, fontWeight: 600, textAlign: 'center' }}>
              Le scan et le PDF sont lus sur ton téléphone, rien n'est envoyé.
            </div>
            {imported.length > 1 && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {imported.map((c, i) => (
                  <button key={i} className={'chip' + (importIdx === i ? ' on' : '')} onClick={() => { setImportIdx(i); fillFrom(c) }}>
                    Carte {i + 1}{c.montant != null ? ` · ${c.montant.toLocaleString('fr-FR')} €` : ''}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* type */}
          <div className="seg">
            <button className={type === 'carte' ? 'on' : ''} onClick={() => setType('carte')}>🎁 Carte cadeau</button>
            <button className={type === 'code' ? 'on' : ''} onClick={() => setType('code')}>🏷️ Code promo</button>
          </div>

          {/* enseigne */}
          <div>
            <label className="label">Enseigne</label>
            <EnseignePicker
              enseignes={enseignes}
              stats={stats}
              picked={picked}
              newNom={newNom}
              onPick={id => { setPicked(id); setNewNom(null) }}
              onCreate={nom => { setNewNom(nom); setPicked(null) }}
              onClear={() => { setPicked(null); setNewNom(null) }}
            />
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

          {/* infos carte */}
          {type === 'carte' && (
            <div className="rise" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div style={{ display: 'flex', gap: 10 }}>
                <div style={{ flex: 1 }}>
                  <label className="label">Code PIN</label>
                  <input className="field num" inputMode="numeric" placeholder="Optionnel" value={pin} onChange={e => setPin(e.target.value)} />
                </div>
                <div style={{ flex: 1.3 }}>
                  <label className="label">Expire le</label>
                  <input className="field" type="date" value={expiration} onChange={e => setExpiration(e.target.value)} />
                </div>
              </div>
              <div>
                <label className="label">N° de carte (si différent du code-barres)</label>
                <input className="field num" placeholder="Optionnel" value={numero} onChange={e => setNumero(e.target.value)} />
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

      {scanning && <ScanSheet onResult={handleScan} onClose={() => setScanning(false)} />}

      {/* save bar */}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '14px var(--pad) 30px', background: 'linear-gradient(0deg, var(--bg) 55%, rgba(9,12,19,0))' }}>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          <Icon name="check" size={20} stroke={2.6} /> Enregistrer {type === 'carte' ? 'la carte' : 'le code'}
        </button>
      </div>
    </div>
  )
}
