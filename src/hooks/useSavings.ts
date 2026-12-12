import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const MONTHS = 7

export function useSavings() {
  const [total, setTotal] = useState(0)
  const [months, setMonths] = useState<number[]>(Array(MONTHS).fill(0))

  useEffect(() => {
    let active = true
    const now = new Date()
    const from = new Date(Math.min(
      new Date(now.getFullYear(), 0, 1).getTime(),
      new Date(now.getFullYear(), now.getMonth() - (MONTHS - 1), 1).getTime(),
    ))
    supabase
      .from('utilisations')
      .select('montant, date')
      .gte('date', from.toISOString().slice(0, 10))
      .then(({ data }) => {
        if (!active) return
        const rows = (data ?? []) as { montant: number; date: string }[]
        const year = String(now.getFullYear())
        setTotal(rows.filter(r => r.date.startsWith(year)).reduce((s, r) => s + Number(r.montant), 0))
        const m = Array(MONTHS).fill(0)
        rows.forEach(r => {
          const d = new Date(r.date)
          const idx = MONTHS - 1 - ((now.getFullYear() - d.getFullYear()) * 12 + now.getMonth() - d.getMonth())
          if (idx >= 0 && idx < MONTHS) m[idx] += Number(r.montant)
        })
        setMonths(m)
      })
    return () => { active = false }
  }, [])

  return { total, months }
}
