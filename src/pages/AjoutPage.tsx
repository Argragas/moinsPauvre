import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useCartes } from '../hooks/useCartes'
import { useCodes } from '../hooks/useCodes'
import { useFamille } from '../hooks/useFamille'
import { type BarcodeFormat, type TypeValeur, type Visibility } from '../lib/types'

const FORMATS: BarcodeFormat[] = ['EAN13', 'CODE128', 'QR', 'AZTEC']

export function AjoutPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const enseigneId = params.get('enseigneId') ?? ''
  const [type, setType] = useState<'carte' | 'code'>(params.get('type') === 'code' ? 'code' : 'carte')
  const [code, setCode] = useState('')
  const [label, setLabel] = useState('')
  const [format, setFormat] = useState<BarcodeFormat>('CODE128')
  const [montant, setMontant] = useState('')
  const [valeur, setValeur] = useState('')
  const [typeValeur, setTypeValeur] = useState<TypeValeur>('pct')
  const [visibility, setVisibility] = useState<Visibility>('personal')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const { addCarte } = useCartes(enseigneId)
  const { addCode } = useCodes(enseigneId)
  const { famille } = useFamille()

  if (!enseigneId) return <Navigate to="/" />

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    const famille_id = visibility === 'family' ? famille?.id ?? null : null
    const { error } = type === 'carte'
      ? await addCarte({ label, code: code.trim(), format_barcode: format, montant_initial: parseFloat(montant), visibility, famille_id })
      : await addCode({ code: code.trim(), format_barcode: format, valeur: valeur ? parseFloat(valeur) : null, type_valeur: valeur ? typeValeur : null, visibility, famille_id })
    setSaving(false)
    if (error) { setError(error.message); return }
    navigate(`/enseigne/${enseigneId}`, { replace: true })
  }

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center gap-3 pt-2">
        <button onClick={() => navigate(-1)} aria-label="Retour" className="text-slate-400">←</button>
        <h1 className="text-xl font-bold">Ajouter</h1>
      </div>

      <div className="flex gap-2">
        {(['carte', 'code'] as const).map(t => (
          <button key={t} onClick={() => setType(t)}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors ${type === t ? 'bg-violet-600' : 'bg-slate-800 text-slate-400'}`}>
            {t === 'carte' ? '🎁 Carte cadeau' : '🏷 Code promo'}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {type === 'carte' && (
          <div>
            <label htmlFor="label" className="block text-xs text-slate-400 mb-1">Label</label>
            <input id="label" value={label} onChange={e => setLabel(e.target.value)} placeholder="ex: Carte anniversaire"
              className="w-full bg-slate-800 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-violet-500" />
          </div>
        )}

        <div>
          <label htmlFor="code" className="block text-xs text-slate-400 mb-1">Code / Numéro *</label>
          <input id="code" value={code} onChange={e => setCode(e.target.value)} required placeholder="ex: 5010123456789"
            className="w-full bg-slate-800 rounded-lg px-3 py-2 font-mono outline-none focus:ring-2 focus:ring-violet-500" />
        </div>

        <div>
          <label htmlFor="format" className="block text-xs text-slate-400 mb-1">Format barcode</label>
          <select id="format" value={format} onChange={e => setFormat(e.target.value as BarcodeFormat)}
            className="w-full bg-slate-800 rounded-lg px-3 py-2 outline-none">
            {FORMATS.map(f => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>

        {type === 'carte' && (
          <div>
            <label htmlFor="montant" className="block text-xs text-slate-400 mb-1">Montant initial (€) *</label>
            <input id="montant" type="number" step="0.01" min="0" value={montant} onChange={e => setMontant(e.target.value)} required
              className="w-full bg-slate-800 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-violet-500" />
          </div>
        )}

        {type === 'code' && (
          <div className="flex gap-2">
            <div className="flex-1">
              <label htmlFor="valeur" className="block text-xs text-slate-400 mb-1">Valeur</label>
              <input id="valeur" type="number" step="0.01" min="0" value={valeur} onChange={e => setValeur(e.target.value)}
                className="w-full bg-slate-800 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-violet-500" />
            </div>
            <div>
              <label htmlFor="typeValeur" className="block text-xs text-slate-400 mb-1">Type</label>
              <select id="typeValeur" value={typeValeur} onChange={e => setTypeValeur(e.target.value as TypeValeur)}
                className="bg-slate-800 rounded-lg px-3 py-2 outline-none">
                <option value="pct">%</option>
                <option value="eur">€</option>
              </select>
            </div>
          </div>
        )}

        {famille && (
          <div>
            <p className="block text-xs text-slate-400 mb-1">Visibilité</p>
            <div className="flex gap-2">
              {(['personal', 'family'] as Visibility[]).map(v => (
                <button key={v} type="button" onClick={() => setVisibility(v)}
                  className={`flex-1 py-2 rounded-lg text-sm transition-colors ${visibility === v ? 'bg-violet-600' : 'bg-slate-800 text-slate-400'}`}>
                  {v === 'personal' ? '🔒 Personnel' : '👨‍👩‍👧 Famille'}
                </button>
              ))}
            </div>
          </div>
        )}

        {error && <p className="text-red-400 text-sm">{error}</p>}

        <button type="submit" disabled={saving}
          className="w-full bg-violet-600 hover:bg-violet-700 rounded-xl py-3 font-semibold transition-colors disabled:opacity-50">
          {saving ? 'Enregistrement...' : 'Enregistrer'}
        </button>
      </form>
    </div>
  )
}
