import { describe, it, expect, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'

const { mockEnseignes } = vi.hoisted(() => ({ mockEnseignes: [
  { id: '1', nom: 'Fnac', logo_url: null, cashback_pct: 5, cashback_source: 'igraal', user_id: 'u1', created_at: '' },
] }))

vi.mock('../lib/supabase', () => {
  const builder = (table: string) => {
    const result = table === 'enseignes'
      ? { data: mockEnseignes, error: null }
      : { data: [{ enseigne_id: '1' }], error: null }
    const q: Record<string, unknown> = {}
    for (const m of ['select', 'eq', 'ilike', 'in', 'is', 'order']) q[m] = vi.fn(() => q)
    q.then = (resolve: (v: unknown) => void) => resolve(result)
    return q
  }
  return { supabase: { from: vi.fn(builder) } }
})

import { useEnseignes } from './useEnseignes'

describe('useEnseignes', () => {
  it('charge les enseignes et leurs compteurs', async () => {
    const { result } = renderHook(() => useEnseignes())
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.enseignes[0].nom).toBe('Fnac')
    expect(result.current.stats['1']).toEqual({ nbCartes: 1, nbCodes: 1 })
  })
})
