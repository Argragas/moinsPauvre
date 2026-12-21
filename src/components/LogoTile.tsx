import { useState } from 'react'

interface LogoTileProps {
  enseigne: { nom: string; mark: string; color: string; fg: string; logoUrl?: string | null }
  size?: number
  radius?: number
}

export function LogoTile({ enseigne, size = 46, radius }: LogoTileProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const logo = enseigne.logoUrl && enseigne.logoUrl !== failedUrl ? enseigne.logoUrl : null
  const fs = size * (enseigne.mark.length > 1 ? 0.34 : 0.42)
  return (
    <div
      className="logo-tile"
      style={{
        width: size,
        height: size,
        background: logo ? '#fff' : enseigne.color,
        color: enseigne.fg,
        fontSize: fs,
        borderRadius: radius ?? size * 0.30,
      }}
    >
      {logo ? (
        <img
          src={logo}
          alt={enseigne.nom}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(logo)}
          style={{ width: '72%', height: '72%', objectFit: 'contain' }}
        />
      ) : (
        enseigne.mark
      )}
    </div>
  )
}
