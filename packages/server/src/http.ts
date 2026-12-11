export type JsonBody = Record<string, unknown>
export type HeaderMap = Record<string, string>

export const THREAD_MESSAGES = /^\/threads\/([^/]+)\/messages$/
export const THREAD = /^\/threads\/([^/]+)$/

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message)
  }
}

/** `127.0.0.1` and `localhost` are the same origin for us: browsers and dev servers mix them freely. */
export function normalizeOrigin(value: string) {
  try {
    const url = new URL(value)
    const host = url.hostname === '127.0.0.1' ? 'localhost' : url.hostname
    return `${url.protocol}//${host}${url.port ? `:${url.port}` : ''}`.toLowerCase()
  } catch {
    return value.replace(/\/$/, '').toLowerCase()
  }
}

export function originAllowed(origin: string, allowed: string[]) {
  if (allowed.includes('*')) return true
  const needle = normalizeOrigin(origin)
  return allowed.some((entry) => normalizeOrigin(entry) === needle)
}

/** Comma-separated `ALLOWED_ORIGINS`, or `undefined` when unset or empty so the server falls back to `*`. */
export function allowedOriginsFromEnv(env: NodeJS.ProcessEnv = process.env): string[] | undefined {
  const origins = env.ALLOWED_ORIGINS?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
  return origins?.length ? origins : undefined
}

export function corsHeaders(request: Request, origins: string[]): HeaderMap {
  const origin = request.headers.get('Origin')
  if (!origin || !originAllowed(origin, origins)) {
    if (origin) console.error(`[nonono-jose] origine refusée : ${origin}. ALLOWED_ORIGINS=${origins.join(',')}`)
    return {}
  }
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Allow-Private-Network': 'true',
    Vary: 'Origin',
  }
}

export function noContent(headers: HeaderMap) {
  return new Response(null, { status: 204, headers })
}

/** Handlers return `null` for "done, nothing to say". */
export function resultResponse(result: unknown, headers: HeaderMap) {
  return result === null ? noContent(headers) : Response.json(result, { headers })
}

export function errorResponse(error: unknown, headers: HeaderMap) {
  if (error instanceof HttpError) return Response.json({ error: error.message }, { status: error.status, headers })
  console.error('[nonono-jose]', error)
  return Response.json({ error: 'Erreur serveur.' }, { status: 500, headers })
}
