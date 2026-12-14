import { avatarPreset } from '../lib/avatars'

interface AvatarProps {
  member: { initials: string; color: string }
  avatar?: string | null
  size?: number
}

export function Avatar({ member, avatar, size = 38 }: AvatarProps) {
  const preset = avatarPreset(avatar)
  return (
    <div className="ava" style={{ width: size, height: size, background: preset?.color ?? member.color, fontSize: size * (preset ? 0.56 : 0.38) }}>
      {preset?.emoji ?? member.initials}
    </div>
  )
}
