import { describe, it, expect } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { LogoTile } from './LogoTile'

const base = { nom: 'Fnac', mark: 'F', color: '#000', fg: '#fff' }

describe('LogoTile', () => {
  it("affiche l'initiale sans logo", () => {
    render(<LogoTile enseigne={{ ...base, logoUrl: null }} />)
    expect(screen.getByText('F')).toBeTruthy()
  })

  it('affiche le logo quand il existe', () => {
    render(<LogoTile enseigne={{ ...base, logoUrl: 'https://example.com/fnac.png' }} />)
    expect(screen.getByAltText('Fnac').getAttribute('src')).toBe('https://example.com/fnac.png')
  })

  it("retombe sur l'initiale si le logo ne charge pas", () => {
    render(<LogoTile enseigne={{ ...base, logoUrl: 'https://example.com/fnac.png' }} />)
    fireEvent.error(screen.getByAltText('Fnac'))
    expect(screen.getByText('F')).toBeTruthy()
  })
})
