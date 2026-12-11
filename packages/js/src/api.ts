import type { Anchor, Thread, User } from './types'
import { trimTrailingSlash } from './urls'

/** A local file as React Native's `FormData` sends it, by URI. */
export type NativeFile = { uri: string; name: string; type: string; size?: number }
/** A browser `File`, or a native one. */
export type UploadFile = File | NativeFile

export type CommentExtras = { screenshot?: Blob | NativeFile | null; files?: UploadFile[] }

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message)
  }
}

type Payload = FormData | Record<string, unknown>

export function createApi(serverUrl: string, getToken: () => string | null) {
  const base = trimTrailingSlash(serverUrl)

  async function request<T>(method: string, path: string, payload?: Payload): Promise<T> {
    const headers: Record<string, string> = {}
    const token = getToken()
    if (token) headers.Authorization = `Bearer ${token}`
    let body: BodyInit | undefined
    if (payload instanceof FormData) {
      body = payload
    } else if (payload) {
      headers['Content-Type'] = 'application/json'
      body = JSON.stringify(payload)
    }

    let response: Response
    try {
      response = await fetch(base + path, { method, headers, body })
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'réseau'
      throw new ApiError(0, `Impossible de joindre ${base} (${reason}). Vérifiez serverUrl et ALLOWED_ORIGINS.`)
    }
    const data = response.status === 204 ? null : await response.json().catch(() => null)
    if (!response.ok) throw new ApiError(response.status, data?.error ?? `HTTP ${response.status}`)
    return data as T
  }

  const projectThreads = (project: string) => `/projects/${encodeURIComponent(project)}/threads`
  const thread = (threadId: string) => `/threads/${encodeURIComponent(threadId)}`

  return {
    requestCode: (name: string, email: string, avatar?: string | null) => request<null>('POST', '/auth/request', { name, email, avatar }),
    verifyCode: (email: string, code: string) => request<{ token: string; user: User }>('POST', '/auth/verify', { email, code }),
    me: () => request<User>('GET', '/auth/me'),
    updateAvatar: (avatar: string) => request<User>('PATCH', '/auth/me', { avatar }),
    logout: () => request<null>('POST', '/auth/logout'),
    /** Without `path`, every thread of the project: admins only. */
    threads: (project: string, path?: string) =>
      request<Thread[]>('GET', projectThreads(project) + (path === undefined ? '' : `?path=${encodeURIComponent(path)}`)),
    /** Every thread of every project: admins only. */
    allThreads: () => request<Thread[]>('GET', '/threads'),
    createThread: (project: string, path: string, anchor: Anchor, body: string, extras?: CommentExtras) =>
      request<Thread>('POST', projectThreads(project), commentPayload({ path, anchor, body }, extras)),
    reply: (threadId: string, body: string, extras?: CommentExtras) =>
      request<Thread>('POST', `${thread(threadId)}/messages`, commentPayload({ body }, extras)),
    setResolved: (threadId: string, resolved: boolean) => request<Thread>('PATCH', thread(threadId), { resolved }),
    deleteThread: (threadId: string) => request<null>('DELETE', thread(threadId)),
    sendAiNotes: (project: string, markdown: string) => request<null>('POST', '/ai/webhook', { project, markdown }),
  }
}

export type Api = ReturnType<typeof createApi>

/** JSON, unless files travel with the comment: then multipart, with object fields as JSON strings. */
function commentPayload(fields: Record<string, unknown>, extras?: CommentExtras): Payload {
  const files = extras?.files?.filter(hasContent) ?? []
  const screenshot = extras?.screenshot && hasContent(extras.screenshot) ? extras.screenshot : null
  if (!screenshot && !files.length) return fields
  const form = new FormData()
  for (const [key, value] of Object.entries(fields)) form.set(key, typeof value === 'string' ? value : JSON.stringify(value))
  if (screenshot) appendFile(form, 'screenshot', screenshot, 'capture.jpg')
  for (const file of files) appendFile(form, 'files', file, file.name)
  return form
}

export function isNativeFile(file: Blob | NativeFile): file is NativeFile {
  return 'uri' in file && typeof file.uri === 'string'
}

/** A native file's size may be unknown: the server checks it. */
function hasContent(file: Blob | NativeFile) {
  return isNativeFile(file) ? file.size !== 0 : file.size > 0
}

function appendFile(form: FormData, key: string, file: Blob | NativeFile, name: string) {
  // React Native reads `{ uri, name, type }` and streams the file itself.
  if (isNativeFile(file)) form.append(key, file as unknown as Blob)
  else form.append(key, file, name)
}
