import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'
import { loadZxing, ZX_FORMATS, ZX_READ } from '../lib/zxing'
import type { BarcodeFormat } from '../lib/types'

export interface ScanResult { code: string; format: BarcodeFormat }

interface ScanSheetProps {
  onResult: (r: ScanResult) => void
  onClose: () => void
}

type Source = ImageData | Blob

async function decode(src: Source): Promise<ScanResult | null> {
  const zx = await loadZxing()
  const results = await zx.readBarcodes(src, { formats: [...ZX_READ], tryHarder: true, maxNumberOfSymbols: 1 })
  const hit = results.find(r => r.isValid && r.text && ZX_FORMATS[r.format])
  return hit ? { code: hit.text, format: ZX_FORMATS[hit.format] } : null
}

export function ScanSheet({ onResult, onClose }: ScanSheetProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const photoRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [reading, setReading] = useState(false)
  const done = useRef(false)

  const finish = (r: ScanResult) => {
    if (done.current) return
    done.current = true
    navigator.vibrate?.(60)
    onResult(r)
  }

  useEffect(() => {
    let stream: MediaStream | null = null
    let timer: ReturnType<typeof setTimeout> | undefined
    let stopped = false
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { willReadFrequently: true })

    const tick = async () => {
      const v = videoRef.current
      if (stopped || done.current || !v || !ctx) return
      if (v.readyState >= 2 && v.videoWidth) {
        canvas.width = v.videoWidth
        canvas.height = v.videoHeight
        ctx.drawImage(v, 0, 0)
        try {
          const r = await decode(ctx.getImageData(0, 0, canvas.width, canvas.height))
          if (r && !stopped) { finish(r); return }
        } catch { /* image illisible, on réessaie */ }
      }
      if (!stopped) timer = setTimeout(tick, 200)
    }

    ;(async () => {
      if (!navigator.mediaDevices?.getUserMedia) { setError("La caméra n'est pas disponible ici."); return }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
        if (stopped) { stream.getTracks().forEach(t => t.stop()); return }
        const v = videoRef.current!
        v.srcObject = stream
        await v.play()
        loadZxing()
        tick()
      } catch {
        setError("Impossible d'ouvrir la caméra. Autorise-la ou prends une photo du code.")
      }
    })()

    return () => {
      stopped = true
      clearTimeout(timer)
      stream?.getTracks().forEach(t => t.stop())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handlePhoto = async (file: File | undefined) => {
    if (!file) return
    setReading(true)
    try {
      const r = await decode(file)
      if (r) finish(r)
      else setError('Aucun code-barres trouvé sur cette photo. Réessaie plus près, bien à plat.')
    } catch {
      setError('Impossible de lire cette photo.')
    } finally {
      setReading(false)
      if (photoRef.current) photoRef.current.value = ''
    }
  }

  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 95, background: '#000', display: 'flex', flexDirection: 'column', color: '#fff' }}>
      <video ref={videoRef} playsInline muted style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      <div style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'calc(14px + env(safe-area-inset-top)) var(--pad) 14px', background: 'linear-gradient(180deg, rgba(0,0,0,0.6), rgba(0,0,0,0))' }}>
        <button className="iconbtn" aria-label="Fermer" onClick={onClose}><Icon name="close" size={22} /></button>
        <div className="h2" style={{ fontSize: 18 }}>Scanner le code</div>
        <div style={{ width: 42 }} />
      </div>
      <div style={{ position: 'relative', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        {error ? (
          <div style={{ textAlign: 'center', fontSize: 15, fontWeight: 600, lineHeight: 1.45, maxWidth: 300 }}>{error}</div>
        ) : (
          <div style={{ width: '82%', maxWidth: 340, aspectRatio: '1.6', borderRadius: 18, boxShadow: '0 0 0 2px rgba(255,255,255,0.85), 0 0 0 9999px rgba(0,0,0,0.45)' }} />
        )}
      </div>
      <div style={{ position: 'relative', padding: '16px var(--pad) calc(30px + env(safe-area-inset-bottom))', background: 'linear-gradient(0deg, rgba(0,0,0,0.7), rgba(0,0,0,0))', textAlign: 'center' }}>
        {!error && <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 14, opacity: 0.85 }}>Place le code-barres dans le cadre</div>}
        <input ref={photoRef} type="file" accept="image/*" capture="environment" hidden onChange={e => handlePhoto(e.target.files?.[0])} />
        <button className="btn btn-ghost" onClick={() => photoRef.current?.click()} disabled={reading}>
          <Icon name="qr" size={19} stroke={2.2} /> {reading ? 'Lecture de la photo…' : 'Prendre une photo à la place'}
        </button>
      </div>
    </div>
  )
}
