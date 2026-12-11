import type { HTMLBundle, Server } from 'bun'
import { randomUUID } from 'node:crypto'
import { parseWebhooks } from './ai'
import { createAuth } from './auth'
import { openDatabase } from './db'
import { corsHeaders, errorResponse, noContent, resultResponse } from './http'
import type { SendCode } from './mail'
import { createPresence, projectTopic, type Broadcast, type SocketData } from './realtime'
import { createRouter, FILE_ROUTE, fileResponse } from './routes'
import { createStore } from './store'
import { createThreadService } from './threads'

export { parseApiKeys } from './auth'
export { allowedOriginsFromEnv } from './http'
export { productionConfigIssues, type ConfigIssues } from './production'
export { consoleSender, resendSender, sendCodeFromEnv, type SendCode } from './mail'

export type ServerOptions = {
  sendCode: SendCode
  port?: number
  dbPath?: string
  /** Addresses on this domain are admins. Defaults to `example.com`, which nobody can receive codes on: set it in production. */
  adminDomain?: string
  /** `['*']` accepts any origin: tokens travel in a header, never in a cookie. */
  allowedOrigins?: string[]
  /** See `parseWebhooks`: a malformed value stops the server from starting. */
  aiWebhookUrl?: string
  /** See `parseApiKeys`: a malformed value stops the server from starting. */
  apiKeys?: string
  /** Admin page served at `/`: every thread of every project. */
  console?: HTMLBundle
}

export function createServer(options: ServerOptions): Server<SocketData> {
  const webhookFor = parseWebhooks(options.aiWebhookUrl)
  if (!options.adminDomain && process.env.NODE_ENV === 'production') {
    console.warn('[nonono-jose] adminDomain is not set: admins default to @example.com, so nobody can be an admin.')
  }
  const adminSuffix = '@' + (options.adminDomain ?? 'example.com').toLowerCase()
  const store = createStore(openDatabase(options.dbPath ?? 'nonono-jose.sqlite'), (email) => (email.endsWith(adminSuffix) ? 'admin' : 'user'))
  const origins = options.allowedOrigins ?? ['*']
  const broadcast: Broadcast = (project, event) => server.publish(projectTopic(project), JSON.stringify(event))
  const auth = createAuth(store, options.sendCode, { config: options.apiKeys, adminSuffix })
  const route = createRouter({ auth, threads: createThreadService(store, broadcast), webhookFor })
  const presence = createPresence(auth.userForToken, broadcast)

  const server: Server<SocketData> = Bun.serve<SocketData>({
    port: options.port ?? 4000,
    routes: options.console ? { '/': options.console } : {},
    async fetch(request, server) {
      const url = new URL(request.url)
      if (url.pathname === '/ws') {
        return server.upgrade(request, { data: { id: randomUUID() } }) ? undefined : new Response('Upgrade attendu.', { status: 426 })
      }
      const cors = corsHeaders(request, origins)
      if (request.method === 'OPTIONS') return noContent(cors)
      const file = url.pathname.match(FILE_ROUTE)
      if (request.method === 'GET' && file) return fileResponse(store.files.byId(file[1]!), cors)
      try {
        return resultResponse(await route(request, url), cors)
      } catch (error) {
        return errorResponse(error, cors)
      }
    },
    websocket: { message: presence.message, close: presence.close },
  })

  return server
}
