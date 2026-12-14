import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Avatar } from './Avatar'

const member = { initials: 'JS', color: '#3E7BFA' }

describe('Avatar', () => {
  it('affiche les initiales sans avatar choisi', () => {
    render(<Avatar member={member} />)
    expect(screen.getByText('JS')).toBeTruthy()
  })

  it("affiche l'emoji de l'avatar choisi", () => {
    render(<Avatar member={member} avatar="renard" />)
    expect(screen.getByText('🦊')).toBeTruthy()
  })

  it('retombe sur les initiales pour un avatar inconnu', () => {
    render(<Avatar member={member} avatar="inconnu" />)
    expect(screen.getByText('JS')).toBeTruthy()
  })
})
