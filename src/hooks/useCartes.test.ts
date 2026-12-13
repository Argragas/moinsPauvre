import { describe, it, expect, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'

const { mockCartes } = vi.hoisted(() => ({ mockCartes: [
  { id: '1', enseigne_id: 'e1', user_id: 'u1', label: 'Ma carte', code: '123', format_barcode: 'EAN13', montant_initial: 50, montant_restant: 45, visibility: 'personal', famille_id: null, archived_at: null, archived_by: null, created_at: '' },
] }))

vi.mock('../lib/supabase', () => ({
  supabase: {
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      is: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({ data: mockCartes, error: null }),
    }),
  },
}))

import { useCartes } from './useCartes'

describe('useCartes', () => {
  it('charge les cartes non archivées pour une enseigne', async () => {
    const { result } = renderHook(() => useCartes('e1'))
    await waitFor(() => expect(result.current.cartes).toHaveLength(1))
    expect(result.current.cartes[0].montant_restant).toBe(45)
  })
})
