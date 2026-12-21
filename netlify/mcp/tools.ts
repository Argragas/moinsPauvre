import { McpServer } from '@modelcontextprotocol/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import * as z from 'zod'

const FORMATS = ['EAN13', 'CODE128', 'QR', 'AZTEC'] as const

const json = (data: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] })

function fail(message: string): never {
  throw new Error(message)
}

const today = () => new Date().toISOString().slice(0, 10)

function addDays(days: number) {
  const d = new Date()
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

const readOnly = { readOnlyHint: true, openWorldHint: false }
const write = { readOnlyHint: false, destructiveHint: false, openWorldHint: false }

export function createMcpServer(db: SupabaseClient, userId: string) {
  const server = new McpServer({ name: 'moinspauvre', version: '1.0.0' })

  async function familleId() {
    const { data } = await db.from('famille_membres').select('famille_id').eq('user_id', userId).limit(1).maybeSingle()
    return (data?.famille_id as string | undefined) ?? fail("Tu ne fais partie d'aucune famille.")
  }

  server.registerTool('resume', {
    title: 'Résumé du portefeuille',
    description: "Solde total des cartes cadeaux actives, cartes qui expirent bientôt et cartes vides pas encore archivées. Point de départ idéal d'une tâche planifiée.",
    inputSchema: z.object({
      jours_expiration: z.number().int().min(1).max(365).default(30).describe('Fenêtre pour « expire bientôt », en jours'),
    }),
    annotations: readOnly,
  }, async ({ jours_expiration }) => {
    const { data, error } = await db
      .from('cartes_cadeaux')
      .select('id, label, montant_restant, date_expiration, visibility, enseignes(nom)')
      .is('archived_at', null)
    if (error) fail(error.message)
    const cartes = (data ?? []).map(c => ({ ...c, montant_restant: Number(c.montant_restant) }))
    const limite = addDays(jours_expiration)
    return json({
      nb_cartes_actives: cartes.length,
      solde_total_eur: Math.round(cartes.reduce((s, c) => s + c.montant_restant, 0) * 100) / 100,
      expirent_bientot: cartes
        .filter(c => c.date_expiration && c.date_expiration <= limite && c.montant_restant > 0)
        .sort((a, b) => String(a.date_expiration).localeCompare(String(b.date_expiration))),
      vides_a_archiver: cartes.filter(c => c.montant_restant <= 0),
    })
  })

  server.registerTool('rechercher_enseignes', {
    title: 'Rechercher des enseignes',
    description: 'Liste les enseignes (magasins), filtrées par nom, avec leur taux de cashback.',
    inputSchema: z.object({ recherche: z.string().max(100).optional() }),
    annotations: readOnly,
  }, async ({ recherche }) => {
    let q = db.from('enseignes').select('id, nom, cashback_pct, cashback_source, cashback_updated_at').order('nom').limit(100)
    if (recherche) q = q.ilike('nom', `%${recherche.replace(/[%_\\]/g, '\\$&')}%`)
    const { data, error } = await q
    if (error) fail(error.message)
    return json(data)
  })

  server.registerTool('creer_enseigne', {
    title: 'Créer une enseigne',
    description: "Ajoute une enseigne. Vérifie d'abord avec rechercher_enseignes qu'elle n'existe pas déjà.",
    inputSchema: z.object({ nom: z.string().trim().min(1).max(100) }),
    annotations: write,
  }, async ({ nom }) => {
    const { data, error } = await db.from('enseignes').insert({ nom }).select('id, nom').single()
    if (error) fail(error.message)
    return json(data)
  })

  server.registerTool('lister_cartes', {
    title: 'Lister les cartes cadeaux',
    description: 'Cartes cadeaux personnelles et de la famille, avec leur solde. Les codes ne sont pas inclus : utilise voir_carte.',
    inputSchema: z.object({
      enseigne_id: z.uuid().optional(),
      inclure_archivees: z.boolean().default(false),
    }),
    annotations: readOnly,
  }, async ({ enseigne_id, inclure_archivees }) => {
    let q = db
      .from('cartes_cadeaux')
      .select('id, label, montant_initial, montant_restant, date_expiration, visibility, archived_at, created_at, enseignes(id, nom)')
      .order('created_at', { ascending: false })
    if (enseigne_id) q = q.eq('enseigne_id', enseigne_id)
    if (!inclure_archivees) q = q.is('archived_at', null)
    const { data, error } = await q
    if (error) fail(error.message)
    return json(data)
  })

  server.registerTool('voir_carte', {
    title: "Voir une carte cadeau",
    description: "Détail d'une carte cadeau (code, numéro, expiration) et son historique de dépenses. Le code PIN n'est jamais renvoyé.",
    inputSchema: z.object({ carte_id: z.uuid() }),
    annotations: readOnly,
  }, async ({ carte_id }) => {
    const { data, error } = await db
      .from('cartes_cadeaux')
      .select('id, label, code, numero, format_barcode, montant_initial, montant_restant, date_expiration, visibility, archived_at, created_at, enseignes(id, nom), utilisations(id, montant, date, note, created_at)')
      .eq('id', carte_id)
      .maybeSingle()
    if (error) fail(error.message)
    return json(data ?? fail('Carte introuvable.'))
  })

  server.registerTool('ajouter_carte', {
    title: 'Ajouter une carte cadeau',
    description: 'Enregistre une nouvelle carte cadeau ; son solde de départ est le montant initial.',
    inputSchema: z.object({
      enseigne_id: z.uuid(),
      code: z.string().trim().min(1).max(200),
      montant_initial: z.number().min(0).max(100000),
      format_barcode: z.enum(FORMATS).default('CODE128'),
      label: z.string().max(100).optional(),
      pin: z.string().max(50).optional(),
      numero: z.string().max(100).optional(),
      date_expiration: z.iso.date().optional(),
      famille: z.boolean().default(false).describe('Partager la carte avec la famille'),
    }),
    annotations: write,
  }, async ({ famille, ...carte }) => {
    const row = {
      ...carte,
      montant_restant: carte.montant_initial,
      visibility: famille ? 'family' : 'personal',
      famille_id: famille ? await familleId() : null,
    }
    const { data, error } = await db.from('cartes_cadeaux').insert(row).select('id, label, montant_restant').single()
    if (error) fail(error.message)
    return json(data)
  })

  server.registerTool('enregistrer_depense', {
    title: 'Enregistrer une dépense',
    description: "Déduit un montant du solde d'une carte cadeau et l'ajoute à son historique.",
    inputSchema: z.object({
      carte_id: z.uuid(),
      montant: z.number().positive().max(100000),
      date: z.iso.date().optional().describe('Par défaut aujourd’hui'),
      note: z.string().max(200).optional(),
    }),
    annotations: write,
  }, async ({ carte_id, montant, date, note }) => {
    const { data: carte, error: e1 } = await db.from('cartes_cadeaux').select('montant_restant').eq('id', carte_id).maybeSingle()
    if (e1) fail(e1.message)
    if (!carte) fail('Carte introuvable.')
    if (montant > Number(carte.montant_restant)) fail(`Le solde (${carte.montant_restant} €) est inférieur à ${montant} €.`)
    const { error } = await db.from('utilisations').insert({ carte_id, montant, date: date ?? today(), note: note ?? null })
    if (error) fail(error.message)
    const { data } = await db.from('cartes_cadeaux').select('id, label, montant_restant').eq('id', carte_id).single()
    return json(data)
  })

  server.registerTool('modifier_carte', {
    title: 'Modifier une carte cadeau',
    description: "Change le libellé ou la date d'expiration d'une carte. Pour le solde, utilise enregistrer_depense.",
    inputSchema: z.object({
      carte_id: z.uuid(),
      label: z.string().max(100).optional(),
      date_expiration: z.iso.date().nullable().optional(),
    }),
    annotations: { ...write, idempotentHint: true },
  }, async ({ carte_id, ...changes }) => {
    if (Object.keys(changes).length === 0) fail('Rien à modifier.')
    const { data, error } = await db.from('cartes_cadeaux').update(changes).eq('id', carte_id).select('id, label, date_expiration').maybeSingle()
    if (error) fail(error.message)
    return json(data ?? fail('Carte introuvable.'))
  })

  server.registerTool('lister_codes_promo', {
    title: 'Lister les codes promo',
    description: 'Codes promo actifs (personnels et famille), avec leur valeur.',
    inputSchema: z.object({ enseigne_id: z.uuid().optional() }),
    annotations: readOnly,
  }, async ({ enseigne_id }) => {
    let q = db
      .from('codes_promo')
      .select('id, code, label, valeur, type_valeur, visibility, created_at, enseignes(id, nom)')
      .is('archived_at', null)
      .order('created_at', { ascending: false })
    if (enseigne_id) q = q.eq('enseigne_id', enseigne_id)
    const { data, error } = await q
    if (error) fail(error.message)
    return json(data)
  })

  server.registerTool('ajouter_code_promo', {
    title: 'Ajouter un code promo',
    description: 'Enregistre un code promo pour une enseigne.',
    inputSchema: z.object({
      enseigne_id: z.uuid(),
      code: z.string().trim().min(1).max(200),
      format_barcode: z.enum(FORMATS).default('CODE128'),
      valeur: z.number().positive().optional(),
      type_valeur: z.enum(['pct', 'eur']).optional(),
      label: z.string().max(100).optional().describe('Ex : « −20% dès 60€ »'),
      famille: z.boolean().default(false),
    }),
    annotations: write,
  }, async ({ famille, ...code }) => {
    const row = {
      ...code,
      visibility: famille ? 'family' : 'personal',
      famille_id: famille ? await familleId() : null,
    }
    const { data, error } = await db.from('codes_promo').insert(row).select('id, code, label').single()
    if (error) fail(error.message)
    return json(data)
  })

  server.registerTool('archiver', {
    title: 'Archiver',
    description: 'Archive une carte cadeau ou un code promo (restaurable depuis Archives dans l’app).',
    inputSchema: z.object({ type: z.enum(['carte', 'code']), id: z.uuid() }),
    annotations: { ...write, idempotentHint: true },
  }, async ({ type, id }) => {
    const table = type === 'carte' ? 'cartes_cadeaux' : 'codes_promo'
    const { data, error } = await db
      .from(table)
      .update({ archived_at: new Date().toISOString(), archived_by: userId })
      .eq('id', id)
      .select('id')
      .maybeSingle()
    if (error) fail(error.message)
    return json(data ? { archive: id } : fail('Élément introuvable.'))
  })

  server.registerTool('restaurer', {
    title: 'Restaurer',
    description: 'Sort une carte cadeau ou un code promo des archives.',
    inputSchema: z.object({ type: z.enum(['carte', 'code']), id: z.uuid() }),
    annotations: { ...write, idempotentHint: true },
  }, async ({ type, id }) => {
    const table = type === 'carte' ? 'cartes_cadeaux' : 'codes_promo'
    const { data, error } = await db.from(table).update({ archived_at: null, archived_by: null }).eq('id', id).select('id').maybeSingle()
    if (error) fail(error.message)
    return json(data ? { restaure: id } : fail('Élément introuvable.'))
  })

  server.registerTool('offres_enseigne', {
    title: 'Offres cashback et cartes à remise',
    description: 'Offres actuelles (cashback et cartes cadeaux à remise) de chaque source pour une enseigne.',
    inputSchema: z.object({ enseigne_id: z.uuid() }),
    annotations: readOnly,
  }, async ({ enseigne_id }) => {
    const { data, error } = await db
      .from('offres')
      .select('source, kind, remise_pct, montants, conditions, scraped_at')
      .eq('enseigne_id', enseigne_id)
      .order('scraped_at', { ascending: false })
    if (error) fail(error.message)
    const seen = new Set<string>()
    return json((data ?? []).filter(o => {
      const key = `${o.source}:${o.kind}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    }))
  })

  return server
}
