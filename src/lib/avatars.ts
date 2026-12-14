export interface AvatarPreset {
  id: string
  emoji: string
  color: string
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  { id: 'renard', emoji: '🦊', color: '#FF8A4C' },
  { id: 'chat', emoji: '🐱', color: '#E8A93C' },
  { id: 'chien', emoji: '🐶', color: '#B07A4F' },
  { id: 'panda', emoji: '🐼', color: '#5A6479' },
  { id: 'koala', emoji: '🐨', color: '#7D8AA6' },
  { id: 'lion', emoji: '🦁', color: '#E8C400' },
  { id: 'grenouille', emoji: '🐸', color: '#34D49A' },
  { id: 'pingouin', emoji: '🐧', color: '#3E7BFA' },
  { id: 'licorne', emoji: '🦄', color: '#E2007A' },
  { id: 'hibou', emoji: '🦉', color: '#7A4CFF' },
  { id: 'poulpe', emoji: '🐙', color: '#FF5C6C' },
  { id: 'baleine', emoji: '🐳', color: '#00B5A5' },
  { id: 'fusee', emoji: '🚀', color: '#2A5BD0' },
  { id: 'cactus', emoji: '🌵', color: '#5B8C2A' },
  { id: 'diamant', emoji: '💎', color: '#74A2FF' },
  { id: 'cochon', emoji: '🐷', color: '#F28CB1' },
  { id: 'abeille', emoji: '🐝', color: '#FFB23E' },
  { id: 'poule', emoji: '🐔', color: '#D9534F' },
]

export function avatarPreset(id: string | null | undefined) {
  return AVATAR_PRESETS.find(p => p.id === id) ?? null
}
