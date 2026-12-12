import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('bwip-js/browser', () => ({
  default: { toCanvas: vi.fn() },
}))

import { BarcodeDisplay } from './BarcodeDisplay'

HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,'

describe('BarcodeDisplay', () => {
  it('affiche un canvas', () => {
    render(<BarcodeDisplay code="123456789012" format="EAN13" />)
    expect(screen.getByRole('img')).toBeInTheDocument()
  })

  it('affiche le code en texte', () => {
    render(<BarcodeDisplay code="123456789012" format="EAN13" />)
    expect(screen.getByText('123456789012')).toBeInTheDocument()
  })
})
