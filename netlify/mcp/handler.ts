import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/server'
import { createClient } from '@supabase/supabase-js'
import { createMcpServer } from './tools.ts'

export interface Env {
  supabaseUrl: string
  supabaseAnonKey: string
}

export function readEnv(): Env {
  const supabaseUrl = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY ?? process.env.VITE_SUPABASE_ANON_KEY
  if (!supabaseUrl || !supabaseAnonKey) throw new Error('SUPABASE_URL / SUPABASE_ANON_KEY manquants')
  return { supabaseUrl, supabaseAnonKey }
}

// Sans openid : Supabase ne peut signer d'ID token qu'avec une clé asymétrique
const SCOPE = 'email'

const metadataUrl = (req: Request) => new URL('/.well-known/oauth-protected-resource/mcp', req.url).href

export function protectedResourceMetadata(req: Request, env: Env) {
  return Response.json({
    resource: new URL('/mcp', req.url).href,
    authorization_servers: [`${env.supabaseUrl.replace(/\/$/, '')}/auth/v1`],
    bearer_methods_supported: ['header'],
    scopes_supported: [SCOPE],
    resource_name: 'MoinsPauvre',
  }, { headers: { 'Access-Control-Allow-Origin': '*' } })
}

function unauthorized(req: Request, description: string) {
  return Response.json(
    { error: 'invalid_token', error_description: description },
    { status: 401, headers: { 'WWW-Authenticate': `Bearer resource_metadata="${metadataUrl(req)}", scope="${SCOPE}"` } },
  )
}

export async function handleMcp(req: Request, env: Env) {
  const token = req.headers.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1]
  if (!token) return unauthorized(req, 'Connexion requise')

  const db = createClient(env.supabaseUrl, env.supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  const { data, error } = await db.auth.getUser(token)
  if (error || !data.user) return unauthorized(req, 'Jeton invalide ou expiré')

  const server = createMcpServer(db, data.user.id)
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
  await server.connect(transport)
  return transport.handleRequest(req)
}
