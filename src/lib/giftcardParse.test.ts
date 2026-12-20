import { describe, it, expect } from 'vitest'
import { buildCard, detectEnseigne, dropOverwritten, parseCardText, toLines, type TextItem } from './giftcardParse'

const ENSEIGNES = ['Auchan', 'Auchan Voyages', 'Carrefour', 'Decathlon', 'E Leclerc', 'Auto E.Leclerc', 'Ikea']

describe('parseCardText', () => {
  it('lit un bon Auchan (code + PIN + validité)', () => {
    const r = parseCardText([
      'REDUC FACTORY - N°ABCDE1',
      'VOTRE E-CARTE CADEAU AUCHAN 1/2',
      '150,00 €',
      "Valable jusqu'au 25/03/2027 inclus",
      'Votre code : 111122223333444455556',
      'Code PIN : 1234',
      'Cette carte est valable dans les magasins Auchan participants',
    ], ENSEIGNES)
    expect(r).toEqual({ enseigneNom: 'Auchan', montant: 150, numero: '111122223333444455556', pin: '1234', expiration: '2027-03-25' })
  })

  it('lit un bon Ikea', () => {
    const r = parseCardText(['VOTRE E-CARTE CADEAU IKEA', '110,00 €', 'Validité: 11/08/2027', 'Votre code: 1234567890123456789', 'Code PIN: 0042'], ENSEIGNES)
    expect(r).toMatchObject({ enseigneNom: 'Ikea', montant: 110, numero: '1234567890123456789', pin: '0042', expiration: '2027-08-11' })
  })

  it('lit une carte Decathlon sans prendre le capital social pour le montant', () => {
    const r = parseCardText([
      'Votre carte cadeau !',
      'N° de carte: 7000000000000001',
      'PIN: 1111',
      "D'un montant de: Valable jusqu'au:",
      '65 € 26/09/2028',
      'E-carte cadeau DECATHLON émise par SPOREKA SAS',
      'Sporeka - SAS au capital de 1 000 000 €',
    ], ENSEIGNES)
    expect(r).toMatchObject({ enseigneNom: 'Decathlon', montant: 65, numero: '7000000000000001', pin: '1111', expiration: '2028-09-26' })
  })

  it('lit une e-carte Carrefour (valeur sous le libellé)', () => {
    const r = parseCardText([
      '100.00 €', 'Message :',
      "AVEC LA E-CARTE CADEAU, C'EST TOUT CARREFOUR QUI S'OFFRE À VOUS !",
      'Date de fin de validité :', '05/12/2027',
      'Numéro de carte :', '50000000000000000000001',
      'PIN : 0901',
      'en indiquant le code PIN (4 chiffres). Magasins Carrefour participants',
    ], ENSEIGNES)
    expect(r).toMatchObject({ enseigneNom: 'Carrefour', montant: 100, numero: '50000000000000000000001', pin: '0901', expiration: '2027-12-05' })
  })

  it('lit une carte Leclerc et choisit la bonne enseigne', () => {
    const r = parseCardText([
      '50.00 €', 'Message', 'ID carte cadeau : 14000000',
      'n° 7200000000001', 'code de sécurité internet : 2974',
      'Ajoutez la directement dans votre application Mon E.Leclerc',
      "valable jusqu'au 19/10/2027 dans tous les centres E.Leclerc",
    ], ENSEIGNES)
    expect(r).toMatchObject({ enseigneNom: 'E Leclerc', montant: 50, numero: '7200000000001', pin: '2974', expiration: '2027-10-19' })
  })

  it('lit une e-carte Primark (numéro sans libellé, « Security Code »)', () => {
    const r = parseCardText([
      "E-carte cadeau Primark Comment l'utiliser ?",
      'Pour profiter de votre e-carte cadeau Primark, rendez-vous en',
      '50 € magasin Primark.',
      '- Utilisable en 1 ou plusieurs fois',
      '5045000000000000001',
      'Security Code 1234',
      'Message',
      "Valable jusqu'au 13/12/2028",
      'Commande N° 00aa0000-0a0a-00aa-0000-',
      '00a0000aa000|1700000000|ifeelgoods|PRK|PRK-PRIMARK-004|0',
    ], ENSEIGNES)
    expect(r).toEqual({ enseigneNom: 'Primark', montant: 50, numero: '5045000000000000001', pin: '1234', expiration: '2028-12-13' })
  })
})

describe('dropOverwritten / toLines', () => {
  it('ignore le texte recouvert par un texte dessiné après', () => {
    const items: TextItem[] = [
      { str: 'code de sécurité internet :', x: 220, y: 601, w: 130, h: 14.7 },
      { str: '3325', x: 353.4, y: 601.2, w: 24.5, h: 14.7 },
      { str: '2974', x: 354.3, y: 604.9, w: 24.5, h: 10.2 },
    ]
    expect(toLines(dropOverwritten(items))).toEqual(['code de sécurité internet : 2974'])
  })

  it("efface seulement la partie recouverte d'un texte plus long", () => {
    const items: TextItem[] = [
      { str: 'code de sécurité internet : 3325', x: 219.1, y: 601.9, w: 158.8, h: 10.8 },
      { str: '2974', x: 354.3, y: 601.8, w: 24.5, h: 11 },
    ]
    const r = parseCardText(toLines(dropOverwritten(items)))
    expect(r.pin).toBe('2974')
  })

  it('range les morceaux de haut en bas et de gauche à droite', () => {
    const items: TextItem[] = [
      { str: 'B', x: 50, y: 100, w: 10, h: 10 },
      { str: 'A', x: 10, y: 101, w: 10, h: 10 },
      { str: 'haut', x: 10, y: 20, w: 30, h: 10 },
    ]
    expect(toLines(items)).toEqual(['haut', 'A B'])
  })
})

describe('detectEnseigne', () => {
  it("retombe sur le nom écrit après « e-carte cadeau » quand l'enseigne est inconnue", () => {
    expect(detectEnseigne('VOTRE E-CARTE CADEAU NATURALIA', [])).toBe('Naturalia')
  })
})

describe('buildCard', () => {
  const parsed = { enseigneNom: 'Decathlon', montant: 65, numero: '7000000000000001', pin: '1111', expiration: '2028-09-26' }

  it('garde le contenu du code-barres et le numéro imprimé à part', () => {
    const c = buildCard(parsed, [{ text: '7000000000000001XX1370000650', format: 'QR' }])
    expect(c).toMatchObject({ code: '7000000000000001XX1370000650', format: 'QR', numero: '7000000000000001' })
  })

  it("n'enregistre pas le numéro en double quand le code-barres est le même", () => {
    expect(buildCard(parsed, [{ text: '7000000000000001', format: 'CODE128' }])).toMatchObject({ code: '7000000000000001', numero: null })
  })

  it('se rabat sur le numéro imprimé en Code 128 sans code-barres lisible', () => {
    expect(buildCard(parsed, [])).toMatchObject({ code: '7000000000000001', format: 'CODE128', numero: null })
  })

  it('ne renvoie rien sans code ni code-barres', () => {
    expect(buildCard({ ...parsed, numero: null }, [])).toBeNull()
  })
})
