export type Role = 'admin' | 'user'

export type User = { id: string; name: string; email: string; role: Role; avatar: string | null }

/**
 * Where a pin sits. `selector` is web only; `x`/`y` are ratios of the anchor box (element on web, screen on native).
 * `label` is native only: the touched view, e.g. `Screen › Picker [testID=picker] « Choisir »`.
 */
export type Anchor = { selector?: string; label?: string; x: number; y: number }

export type Attachment = { id: string; name: string; type: string; size: number; url: string }

export type Message = {
  id: string
  author: User
  body: string
  createdAt: number
  /** Path on the review server, captured when the comment was sent. */
  screenshot: string | null
  attachments: Attachment[]
}

export type Thread = {
  id: string
  project: string
  path: string
  anchor: Anchor
  author: User
  resolved: boolean
  createdAt: number
  messages: Message[]
}

export type Peer = { id: string; user: User; path: string; cursor?: { x: number; y: number } }

export type AiNote = {
  id: string
  path: string
  comment: string
  createdAt: number
  target?: { selector: string; tag: string; text: string; classes: string; box: { x: number; y: number; width: number; height: number } }
  anchor?: Anchor
}

export type ServerEvent =
  | { type: 'ready'; self: string; peers: Peer[] }
  | { type: 'join'; peer: Peer }
  | { type: 'leave'; id: string }
  | { type: 'path'; id: string; path: string }
  | { type: 'cursor'; id: string; x: number; y: number }
  | { type: 'thread'; thread: Thread }
  | { type: 'thread-deleted'; id: string }

export type ClientEvent =
  | { type: 'auth'; token: string; project: string; path: string }
  | { type: 'path'; path: string }
  | { type: 'cursor'; x: number; y: number }

export interface TokenStorage {
  getItem(key: string): string | null | Promise<string | null>
  setItem(key: string, value: string): void | Promise<void>
  removeItem(key: string): void | Promise<void>
}
