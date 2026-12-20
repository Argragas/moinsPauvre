import { useNavigate } from 'react-router-dom'
import { Icon } from './Icon'

export function CarteActions({ carteId }: { carteId: string }) {
  const navigate = useNavigate()
  return (
    <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
      <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => navigate(`/barcode/carte/${carteId}`)}>
        <Icon name="qr" size={17} /> Voir la carte
      </button>
      <button className="btn btn-ghost btn-sm" style={{ flex: 1 }} onClick={() => navigate(`/historique/${carteId}`)}>
        Historique <Icon name="chev" size={15} />
      </button>
    </div>
  )
}
