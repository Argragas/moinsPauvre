import { Avatar } from './Avatar'
import { AVATAR_PRESETS } from '../lib/avatars'

interface AvatarSheetProps {
  name: string
  initials: { initials: string; color: string }
  current: string | null
  onPick: (avatar: string | null) => void
  onLogout: () => void
  onClose: () => void
}

export function AvatarSheet({ name, initials, current, onPick, onLogout, onClose }: AvatarSheetProps) {
  const option = (id: string | null, label: string) => {
    const selected = current === id
    return (
      <button
        key={id ?? 'initiales'}
        aria-label={label}
        aria-pressed={selected}
        onClick={() => onPick(id)}
        style={{
          display: 'flex', justifyContent: 'center', padding: 4, borderRadius: 999, background: 'none', border: 'none', cursor: 'pointer',
          boxShadow: selected ? '0 0 0 2.5px var(--accent-2)' : 'none',
        }}
      >
        <Avatar member={initials} avatar={id} size={52} />
      </button>
    )
  }

  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 90, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', background: 'rgba(5,7,12,0.55)', backdropFilter: 'blur(3px)' }} onClick={onClose}>
      <div onClick={ev => ev.stopPropagation()} style={{ background: 'var(--surface)', borderRadius: '26px 26px 0 0', padding: '10px 22px calc(30px + env(safe-area-inset-bottom))', boxShadow: 'inset 0 1px 0 var(--border-strong)', animation: 'rise 0.3s var(--ease) both', color: 'var(--text)' }}>
        <div style={{ width: 40, height: 5, borderRadius: 99, background: 'var(--surface-3)', margin: '0 auto 18px' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <Avatar member={initials} avatar={current} size={56} />
          <div>
            <div className="h2" style={{ fontSize: 20 }}>{name}</div>
            <div className="dim" style={{ fontSize: 13.5, fontWeight: 600 }}>Choisis ton avatar, visible par ta famille.</div>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(60px, 1fr))', gap: 8, marginBottom: 22 }}>
          {option(null, 'Initiales')}
          {AVATAR_PRESETS.map(p => option(p.id, p.id))}
        </div>
        <button className="btn btn-ghost" onClick={onLogout}>Se déconnecter</button>
      </div>
    </div>
  )
}
