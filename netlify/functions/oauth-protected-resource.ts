import type { Config } from '@netlify/functions'
import { protectedResourceMetadata, readEnv } from '../mcp/handler.ts'

export default (req: Request) => protectedResourceMetadata(req, readEnv())

export const config: Config = {
  path: ['/.well-known/oauth-protected-resource', '/.well-known/oauth-protected-resource/mcp'],
}
