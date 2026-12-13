import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { EnseignePicker } from './EnseignePicker'
import type { Enseigne } from '../lib/types'

const mk = (id: string, nom: string) => ({ id, nom }) as Enseigne
const enseignes = [mk('1', 'Fnac'), mk('2', 'Décathlon'), mk('3', 'Darty')]

describe('EnseignePicker', () => {
  it('propose les enseignes utilisées puis filtre à la frappe', () => {
    const onPick = vi.fn()
    render(<EnseignePicker enseignes={enseignes} stats={{ '3': { nbCartes: 1, nbCodes: 0 } }} picked={null} newNom={null} onPick={onPick} onCreate={vi.fn()} onClear={vi.fn()} />)
    expect(screen.getByText('Darty')).toBeTruthy()
    expect(screen.queryByText('Fnac')).toBeNull()
    fireEvent.change(screen.getByPlaceholderText('Rechercher une enseigne…'), { target: { value: 'deca' } })
    fireEvent.click(screen.getByText('Décathlon'))
    expect(onPick).toHaveBeenCalledWith('2')
  })

  it('propose de créer une enseigne inconnue', () => {
    const onCreate = vi.fn()
    render(<EnseignePicker enseignes={enseignes} stats={{}} picked={null} newNom={null} onPick={vi.fn()} onCreate={onCreate} onClear={vi.fn()} />)
    fireEvent.change(screen.getByPlaceholderText('Rechercher une enseigne…'), { target: { value: 'Boulanger' } })
    fireEvent.click(screen.getByText('Créer « Boulanger »'))
    expect(onCreate).toHaveBeenCalledWith('Boulanger')
  })
})
