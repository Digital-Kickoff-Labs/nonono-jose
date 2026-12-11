import { createHash, randomBytes, randomInt } from 'node:crypto'
import type { User } from '@digital-kickoff-labs/nonono-jose-js'
import { HttpError, THREAD, THREAD_MESSAGES, type JsonBody } from './http'
import type { SendCode } from './mail'
import type { Store } from './store'
import { avatarField, email, text } from './validate'

const CODE_TTL = 10 * 60_000
const CODE_RESEND_DELAY = 30_000
const CODE_MAX_ATTEMPTS = 5
const SESSION_TTL = 30 * 24 * 3600_000
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const API_KEY_MIN_LENGTH = 32

export type Auth = ReturnType<typeof createAuth>

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex')

function bearerToken(request: Request) {
  return request.headers.get('Authorization')?.replace(/^Bearer /, '')
}

const API_KEY_ENTRY = /^([\w.-]+)(:reply)?=(.+)$/

export type ApiKeyAccount = { name: string; canReply: boolean }

export type ApiAccess = { config: string | undefined; adminSuffix: string }

/** `API_KEYS` is `name=key` pairs separated by commas: one read-only admin account `api-<name>@<ADMIN_EMAIL_DOMAIN>` per key, `name:reply=key` also lets it reply in threads and resolve or reopen them. Throws on anything else. */
export function parseApiKeys(config: string | undefined) {
  const accounts = new Map<string, ApiKeyAccount>()
  for (const entry of (config ?? '').split(',').map((item) => item.trim()).filter(Boolean)) {
    const match = entry.match(API_KEY_ENTRY)
    if (!match) throw new Error(`API_KEYS : chaque entrée doit s’écrire nom=clé ou nom:reply=clé (entrée n° ${accounts.size + 1}).`)
    const name = match[1]!.toLowerCase()
    const key = match[3]!
    if (key.length < API_KEY_MIN_LENGTH) throw new Error(`API_KEYS : la clé « ${name} » doit faire au moins ${API_KEY_MIN_LENGTH} caractères.`)
    if ([...accounts.values()].some((account) => account.name === name)) throw new Error(`API_KEYS : « ${name} » est déclaré deux fois.`)
    if (accounts.has(sha256(key))) throw new Error(`API_KEYS : la clé « ${name} » est déjà utilisée par une autre entrée.`)
    accounts.set(sha256(key), { name, canReply: match[2] !== undefined })
  }
  return accounts
}

function isThreadReplyOrResolution(request: Request) {
  const { pathname } = new URL(request.url)
  return (request.method === 'POST' && THREAD_MESSAGES.test(pathname)) || (request.method === 'PATCH' && THREAD.test(pathname))
}

function apiKeyUsers(store: Store, access: ApiAccess) {
  const accounts = new Map<string, { userId: string; canReply: boolean }>()
  for (const [keyHash, { name, canReply }] of parseApiKeys(access.config)) {
    accounts.set(keyHash, { userId: store.users.upsert(`api-${name}${access.adminSuffix}`, name, null).id, canReply })
  }
  return (tokenHash: string) => {
    const account = accounts.get(tokenHash)
    if (!account) return null
    const user = store.users.byId(account.userId)
    return user ? { user, canReply: account.canReply } : null
  }
}

/** Passwordless sign-in: a 6-digit code by e-mail, then an opaque session token stored hashed. */
export function createAuth(store: Store, sendCode: SendCode, apiAccess: ApiAccess) {
  const userForApiKey = apiKeyUsers(store, apiAccess)

  async function requestCode(body: JsonBody) {
    const name = text(body.name, 'nom', 80)
    const address = email(body.email)
    if (!EMAIL.test(address)) throw new HttpError(400, 'Adresse e-mail invalide.')
    const sentAt = store.codes.sentAt(address)
    if (sentAt !== null && Date.now() - sentAt < CODE_RESEND_DELAY) {
      throw new HttpError(429, 'Un code vient de partir. Patientez 30 secondes avant d’en redemander un.')
    }
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
    const avatar = avatarField(body.avatar)
    const codeHash = sha256(code)
    store.codes.save({ email: address, name, codeHash, expiresAt: Date.now() + CODE_TTL, sentAt: Date.now(), avatar })
    try {
      await sendCode({ email: address, name }, code)
    } catch (error) {
      store.codes.discard(address, codeHash)
      throw new HttpError(502, error instanceof Error ? error.message : 'Envoi du code impossible.')
    }
    return null
  }

  function verifyCode(body: JsonBody) {
    const address = email(body.email)
    const code = text(body.code, 'code', 12)
    const pending = store.codes.find(address)
    if (!pending || pending.expires_at < Date.now()) throw new HttpError(400, 'Code expiré. Demandez-en un nouveau.')
    if (pending.attempts >= CODE_MAX_ATTEMPTS) throw new HttpError(429, 'Trop d’essais. Demandez un nouveau code.')
    if (pending.code_hash !== sha256(code)) {
      store.codes.countAttempt(address)
      throw new HttpError(400, 'Code incorrect.')
    }
    store.codes.consume(address)
    const user = store.users.upsert(address, pending.name, pending.avatar)
    const token = randomBytes(32).toString('base64url')
    store.sessions.create(sha256(token), user.id, Date.now() + SESSION_TTL)
    return { token, user }
  }

  function userForToken(token: string) {
    return store.sessions.user(sha256(token), Date.now())
  }

  function authenticate(request: Request) {
    const token = bearerToken(request)
    const apiAccount = token ? userForApiKey(sha256(token)) : null
    if (apiAccount && request.method !== 'GET' && !(apiAccount.canReply && isThreadReplyOrResolution(request))) {
      throw new HttpError(403, apiAccount.canReply ? 'Clé API limitée à la lecture, aux réponses et à la résolution des fils.' : 'Clé API en lecture seule.')
    }
    const user = apiAccount?.user ?? (token ? userForToken(token) : null)
    if (!user) throw new HttpError(401, 'Session absente ou expirée.')
    return user
  }

  function logout(request: Request) {
    const token = bearerToken(request)
    if (token) store.sessions.revoke(sha256(token))
    return null
  }

  function updateAvatar(user: User, body: JsonBody) {
    const avatar = avatarField(body.avatar)
    if (!avatar) throw new HttpError(400, 'Choisissez une photo.')
    return store.users.setAvatar(user.id, avatar)
  }

  return { requestCode, verifyCode, userForToken, authenticate, logout, updateAvatar }
}
