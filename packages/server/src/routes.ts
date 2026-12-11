import { relayAiNotes, type WebhookFor } from './ai'
import type { Auth } from './auth'
import { HttpError, THREAD, THREAD_MESSAGES, type HeaderMap, type JsonBody } from './http'
import type { ThreadService } from './threads'
import type { UploadForm } from './uploads'
import { text } from './validate'

type Services = { auth: Auth; threads: ThreadService; webhookFor: WebhookFor }
type StoredFileContent = { name: string; mediaType: string; bytes: Uint8Array }

export const FILE_ROUTE = /^\/files\/([0-9a-f-]{36})$/i
const PROJECT_THREADS = /^\/projects\/([^/]+)\/threads$/

async function readBody(request: Request): Promise<{ body: JsonBody; form: UploadForm | null }> {
  const multipart = (request.headers.get('content-type') ?? '').includes('multipart/form-data')
  if (multipart) return { body: {}, form: (await request.formData()) as unknown as UploadForm }
  if (request.method === 'GET' || request.method === 'DELETE') return { body: {}, form: null }
  const parsed: unknown = await request.json().catch(() => ({}))
  return { body: parsed && typeof parsed === 'object' ? (parsed as JsonBody) : {}, form: null }
}

/** The JSON API. A handler returns the response payload, or `null` for 204. */
export function createRouter({ auth, threads, webhookFor }: Services) {
  return async function route(request: Request, url: URL): Promise<unknown> {
    const { pathname } = url
    const { method } = request
    const { body, form } = await readBody(request)

    if (method === 'GET' && pathname === '/health') return { ok: true }
    if (method === 'POST' && pathname === '/auth/request') return auth.requestCode(body)
    if (method === 'POST' && pathname === '/auth/verify') return auth.verifyCode(body)

    const user = auth.authenticate(request)
    if (method === 'GET' && pathname === '/auth/me') return user
    if (method === 'PATCH' && pathname === '/auth/me') return auth.updateAvatar(user, body)
    if (method === 'POST' && pathname === '/auth/logout') return auth.logout(request)
    if (method === 'POST' && pathname === '/ai/webhook') return relayAiNotes(webhookFor, user, body)

    if (method === 'GET' && pathname === '/threads') return threads.listAll(user)

    const projectRoute = pathname.match(PROJECT_THREADS)
    if (projectRoute) {
      const project = text(decodeURIComponent(projectRoute[1]!), 'project', 200)
      if (method === 'GET') return threads.list(user, project, url.searchParams.get('path'))
      if (method === 'POST') return threads.create(user, project, body, form)
    }

    const messagesRoute = pathname.match(THREAD_MESSAGES)
    if (messagesRoute && method === 'POST') return threads.reply(user, messagesRoute[1]!, body, form)

    const threadRoute = pathname.match(THREAD)
    if (threadRoute && method === 'PATCH') return threads.setResolved(threadRoute[1]!, body)
    if (threadRoute && method === 'DELETE') return threads.remove(user, threadRoute[1]!)

    throw new HttpError(404, 'Route inconnue.')
  }
}

/** Files are public by unguessable id, served with the sniffed type and never as HTML. */
export function fileResponse(file: StoredFileContent | null, cors: HeaderMap) {
  if (!file) return new Response('Introuvable.', { status: 404, headers: cors })
  const inline = file.mediaType.startsWith('image/') || file.mediaType === 'application/pdf'
  const filename = file.name.replace(/["\r\n]/g, '')
  return new Response(Buffer.from(file.bytes), {
    headers: {
      ...cors,
      'Content-Type': file.mediaType,
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${filename}"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=31536000, immutable',
    },
  })
}
