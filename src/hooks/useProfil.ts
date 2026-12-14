import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export function useProfil(userId: string | undefined) {
  const [avatar, setAvatar] = useState<string | null>(null)

  useEffect(() => {
    if (!userId) return
    let active = true
    supabase.from('profils').select('avatar').eq('user_id', userId).maybeSingle()
      .then(({ data }) => { if (active) setAvatar(data?.avatar ?? null) })
    return () => { active = false }
  }, [userId])

  const choisirAvatar = async (next: string | null) => {
    if (!userId) return { error: null }
    const previous = avatar
    setAvatar(next)
    const { error } = await supabase.from('profils')
      .upsert({ user_id: userId, avatar: next, updated_at: new Date().toISOString() })
    if (error) setAvatar(previous)
    return { error }
  }

  return { avatar, choisirAvatar }
}
