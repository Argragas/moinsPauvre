// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { handleMcp, protectedResourceMetadata } from './handler.ts'
import { createMcpServer } from './tools.ts'

const env = { supabaseUrl: 'https://ref.supabase.co', supabaseAnonKey: 'anon' }

type Call = { table: string; ops: [string, unknown[]][] }

// Faux client Supabase : chaque from() renvoie une chaîne qui enregistre ses appels
// et se résout avec la prochaine réponse prévue pour cette table.
function fakeDb(responses: Record<string, unknown[]>) {
  const calls: Call[] = []
  const db = {
    from(table: string) {
      const call: Call = { table, ops: [] }
      calls.push(call)
      const chain: Record<string, unknown> = new Proxy({}, {
        get(_t, prop) {
          if (prop === 'then') {
            const next = responses[table]?.shift() ?? { data: null, error: null }
            return (resolve: (v: unknown) => void) => resolve(next)
          }
          return (...args: unknown[]) => { call.ops.push([String(prop), args]); return chain }
        },
      })
      return chain
    },
  }
  return { db: db as unknown as SupabaseClient, calls }
}

async function callTool(db: SupabaseClient, name: string, args: Record<string, unknown>) {
  const server = createMcpServer(db, 'user-1')
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
  await server.connect(transport)
  const res = await transport.handleRequest(new Request('https://app.test/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
  }))
  const body = await res.json()
  const result = body.result as { isError?: boolean; content: { text: string }[] }
  return { isError: !!result.isError, text: result.content[0].text }
}

describe('point d’entrée /mcp', () => {
  it('demande une connexion OAuth sans jeton', async () => {
    const res = await handleMcp(new Request('https://app.test/mcp', { method: 'POST' }), env)
    expect(res.status).toBe(401)
    expect(res.headers.get('www-authenticate')).toContain(
      'resource_metadata="https://app.test/.well-known/oauth-protected-resource/mcp"',
    )
  })

  it('désigne Supabase Auth comme serveur d’autorisation', async () => {
    const res = protectedResourceMetadata(new Request('https://app.test/.well-known/oauth-protected-resource/mcp'), env)
    expect(await res.json()).toMatchObject({
      resource: 'https://app.test/mcp',
      authorization_servers: ['https://ref.supabase.co/auth/v1'],
    })
  })
})

describe('outils', () => {
  const carteId = '7b0c2a52-4b0e-4b8e-9c55-0a6f2d4b1c11'

  it('enregistre une dépense et renvoie le nouveau solde', async () => {
    const { db, calls } = fakeDb({
      cartes_cadeaux: [
        { data: { montant_restant: 50 }, error: null },
        { data: { id: carteId, label: 'Fnac', montant_restant: 30 }, error: null },
      ],
      utilisations: [{ data: null, error: null }],
    })
    const r = await callTool(db, 'enregistrer_depense', { carte_id: carteId, montant: 20, date: '2026-12-21' })
    expect(r.isError).toBe(false)
    expect(JSON.parse(r.text).montant_restant).toBe(30)
    const insert = calls.find(c => c.table === 'utilisations')!.ops.find(([op]) => op === 'insert')!
    expect(insert[1][0]).toEqual({ carte_id: carteId, montant: 20, date: '2026-12-21', note: null })
  })

  it('refuse une dépense supérieure au solde', async () => {
    const { db, calls } = fakeDb({ cartes_cadeaux: [{ data: { montant_restant: 10 }, error: null }] })
    const r = await callTool(db, 'enregistrer_depense', { carte_id: carteId, montant: 20 })
    expect(r.isError).toBe(true)
    expect(calls.some(c => c.table === 'utilisations')).toBe(false)
  })

  it('résume le solde et les cartes qui expirent', async () => {
    const soon = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10)
    const { db } = fakeDb({
      cartes_cadeaux: [{
        data: [
          { id: 'a', montant_restant: '25.5', date_expiration: soon },
          { id: 'b', montant_restant: '0', date_expiration: null },
          { id: 'c', montant_restant: '10', date_expiration: '2099-01-01' },
        ],
        error: null,
      }],
    })
    const r = JSON.parse((await callTool(db, 'resume', {})).text)
    expect(r.solde_total_eur).toBe(35.5)
    expect(r.expirent_bientot.map((c: { id: string }) => c.id)).toEqual(['a'])
    expect(r.vides_a_archiver.map((c: { id: string }) => c.id)).toEqual(['b'])
  })
})
