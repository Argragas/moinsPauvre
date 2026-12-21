import type { Config } from '@netlify/functions'
import { handleMcp, readEnv } from '../mcp/handler.ts'

export default (req: Request) => handleMcp(req, readEnv())

export const config: Config = { path: '/mcp' }
