import { describe, it, expect } from 'vitest'
import { normalize, searchByNom } from './search'

const list = [
  { nom: 'Fnac' }, { nom: 'Darty' }, { nom: 'Galeries Lafayette' }, { nom: 'Décathlon' },
  { nom: 'Leroy Merlin' }, { nom: 'La Fnac Pro' },
]

describe('searchByNom', () => {
  it('ignore accents, casse et espaces', () => {
    expect(normalize('Déca thlon')).toBe('decathlon')
    expect(searchByNom(list, 'deca').map(e => e.nom)).toEqual(['Décathlon'])
  })
  it('classe le début du nom avant le début de mot puis le contenu', () => {
    expect(searchByNom(list, 'fnac').map(e => e.nom)).toEqual(['Fnac', 'La Fnac Pro'])
    expect(searchByNom(list, 'lafa').map(e => e.nom)).toEqual(['Galeries Lafayette'])
    expect(searchByNom(list, 'merl').map(e => e.nom)).toEqual(['Leroy Merlin'])
  })
  it('renvoie une liste vide sans recherche', () => {
    expect(searchByNom(list, '  ')).toEqual([])
  })
})
