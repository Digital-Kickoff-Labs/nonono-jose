import type { Database } from 'bun:sqlite'
import { randomUUID } from 'node:crypto'
import type { Anchor, Attachment, Message, Role, Thread, User } from '@digital-kickoff-labs/nonono-jose-js'
import type { StoredFile } from './uploads'

type UserRow = { id: string; email: string; name: string; avatar: string | null }
type CodeRow = { name: string; code_hash: string; expires_at: number; attempts: number; avatar: string | null }
type ThreadRow = { id: string; project: string; path: string; anchor: string; author_id: string; resolved: number; created_at: number }
type MessageRow = { id: string; thread_id: string; author_id: string; body: string; created_at: number }
type FileRow = { id: string; message_id: string; kind: string; name: string; media_type: string; size: number }
type FileContentRow = { name: string; media_type: string; bytes: Uint8Array }

export type PendingCode = { email: string; name: string; codeHash: string; expiresAt: number; sentAt: number; avatar: string | null }
export type NewThread = { project: string; path: string; anchor: Anchor; authorId: string; body: string; files: StoredFile[] }
export type Store = ReturnType<typeof createStore>

const placeholders = (values: unknown[]) => values.map(() => '?').join(',')
const fileUrl = (id: string) => `/files/${id}`

/** Every SQL query of the server. `roleFor` decides who is admin, from the e-mail address. */
export function createStore(db: Database, roleFor: (email: string) => Role) {
  const toUser = (row: UserRow): User => ({ id: row.id, name: row.name, email: row.email, role: roleFor(row.email), avatar: row.avatar })

  const query = {
    userById: db.query<UserRow, [string]>('SELECT * FROM users WHERE id = ?'),
    upsertUser: db.query<UserRow, [string, string, string, string | null, number]>(
      'INSERT INTO users (id, email, name, avatar, created_at) VALUES (?, ?, ?, ?, ?) ' +
        'ON CONFLICT(email) DO UPDATE SET name = excluded.name, avatar = COALESCE(excluded.avatar, users.avatar) RETURNING *'
    ),
    setAvatar: db.query<UserRow, [string, string]>('UPDATE users SET avatar = ? WHERE id = ? RETURNING *'),
    code: db.query<CodeRow, [string]>('SELECT * FROM codes WHERE email = ?'),
    codeSentAt: db.query<{ sent_at: number }, [string]>('SELECT sent_at FROM codes WHERE email = ?'),
    saveCode: db.query('INSERT OR REPLACE INTO codes (email, name, code_hash, expires_at, attempts, sent_at, avatar) VALUES (?, ?, ?, ?, 0, ?, ?)'),
    deleteCode: db.query('DELETE FROM codes WHERE email = ?'),
    deleteCodeHash: db.query('DELETE FROM codes WHERE email = ? AND code_hash = ?'),
    countAttempt: db.query('UPDATE codes SET attempts = attempts + 1 WHERE email = ?'),
    createSession: db.query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)'),
    sessionUser: db.query<UserRow, [string, number]>(
      'SELECT users.* FROM sessions JOIN users ON users.id = sessions.user_id WHERE token_hash = ? AND expires_at > ?'
    ),
    deleteSession: db.query('DELETE FROM sessions WHERE token_hash = ?'),
    insertThread: db.query('INSERT INTO threads (id, project, path, anchor, author_id, created_at) VALUES (?, ?, ?, ?, ?, ?)'),
    insertMessage: db.query('INSERT INTO messages (id, thread_id, author_id, body, created_at) VALUES (?, ?, ?, ?, ?)'),
    insertFile: db.query('INSERT INTO files (id, message_id, kind, name, media_type, bytes) VALUES (?, ?, ?, ?, ?, ?)'),
    setResolved: db.query('UPDATE threads SET resolved = ? WHERE id = ?'),
    deleteThread: db.query('DELETE FROM threads WHERE id = ?'),
    file: db.query<FileContentRow, [string]>('SELECT name, media_type, bytes FROM files WHERE id = ?'),
  }

  /** Users are never deleted, so a missing row is a bug, not a client error. */
  function existingUser(row: UserRow | null, key: string) {
    if (!row) throw new Error(`user ${key} not found`)
    return toUser(row)
  }

  const userById = (id: string) => existingUser(query.userById.get(id), id)

  function insertMessage(threadId: string, authorId: string, body: string, files: StoredFile[], createdAt: number) {
    const messageId = randomUUID()
    query.insertMessage.run(messageId, threadId, authorId, body, createdAt)
    for (const file of files) query.insertFile.run(randomUUID(), messageId, file.kind, file.name, file.mediaType, file.bytes)
  }

  const insertThread = db.transaction((thread: NewThread) => {
    const id = randomUUID()
    const now = Date.now()
    query.insertThread.run(id, thread.project, thread.path, JSON.stringify(thread.anchor), thread.authorId, now)
    insertMessage(id, thread.authorId, thread.body, thread.files, now)
    return id
  })

  const insertReply = db.transaction((threadId: string, authorId: string, body: string, files: StoredFile[]) => {
    insertMessage(threadId, authorId, body, files, Date.now())
  })

  /** Loads threads with their messages, authors and file metadata in three queries. */
  function loadThreads(where: string, ...params: string[]): Thread[] {
    const rows = db.query<ThreadRow, string[]>(`SELECT * FROM threads WHERE ${where} ORDER BY created_at`).all(...params)
    if (!rows.length) return []
    const threadIds = rows.map((row) => row.id)
    const messages = db
      .query<MessageRow, string[]>(`SELECT * FROM messages WHERE thread_id IN (${placeholders(threadIds)}) ORDER BY created_at`)
      .all(...threadIds)
    const messageIds = messages.map((message) => message.id)
    const files = messageIds.length
      ? db
          .query<FileRow, string[]>(
            `SELECT id, message_id, kind, name, media_type, length(bytes) AS size FROM files WHERE message_id IN (${placeholders(messageIds)})`
          )
          .all(...messageIds)
      : []

    const users = new Map<string, User>()
    const author = (id: string) => users.get(id) ?? users.set(id, userById(id)).get(id)!
    const filesOf = (messageId: string) => {
      const owned = files.filter((file) => file.message_id === messageId)
      const screenshot = owned.find((file) => file.kind === 'screenshot')
      const attachments: Attachment[] = owned
        .filter((file) => file.kind === 'attachment')
        .map((file) => ({ id: file.id, name: file.name, type: file.media_type, size: Number(file.size), url: fileUrl(file.id) }))
      return { screenshot: screenshot ? fileUrl(screenshot.id) : null, attachments }
    }
    const toMessage = (message: MessageRow): Message => ({
      id: message.id,
      author: author(message.author_id),
      body: message.body,
      createdAt: message.created_at,
      ...filesOf(message.id),
    })

    return rows.map((row) => ({
      id: row.id,
      project: row.project,
      path: row.path,
      anchor: JSON.parse(row.anchor) as Anchor,
      author: author(row.author_id),
      resolved: row.resolved === 1,
      createdAt: row.created_at,
      messages: messages.filter((message) => message.thread_id === row.id).map(toMessage),
    }))
  }

  return {
    users: {
      byId: userById,
      /** Creates the user on first sign-in; later sign-ins update the name and keep the photo unless a new one is given. */
      upsert(email: string, name: string, avatar: string | null) {
        return existingUser(query.upsertUser.get(randomUUID(), email, name, avatar, Date.now()), email)
      },
      setAvatar: (id: string, avatar: string) => existingUser(query.setAvatar.get(avatar, id), id),
    },
    codes: {
      find: (email: string) => query.code.get(email),
      sentAt: (email: string) => query.codeSentAt.get(email)?.sent_at ?? null,
      save(code: PendingCode) {
        query.saveCode.run(code.email, code.name, code.codeHash, code.expiresAt, code.sentAt, code.avatar)
      },
      countAttempt(email: string) {
        query.countAttempt.run(email)
      },
      consume(email: string) {
        query.deleteCode.run(email)
      },
      /** Only drops this exact code, so a concurrent newer request is left alone. */
      discard(email: string, codeHash: string) {
        query.deleteCodeHash.run(email, codeHash)
      },
    },
    sessions: {
      create(tokenHash: string, userId: string, expiresAt: number) {
        query.createSession.run(tokenHash, userId, expiresAt)
      },
      user(tokenHash: string, now: number) {
        const row = query.sessionUser.get(tokenHash, now)
        return row ? toUser(row) : null
      },
      revoke(tokenHash: string) {
        query.deleteSession.run(tokenHash)
      },
    },
    threads: {
      byId: (id: string) => loadThreads('id = ?', id)[0] ?? null,
      // ponytail: unbounded, one placeholder per message (SQLite caps at 32766); paginate or filter by project if it grows.
      all: () => loadThreads('1 = 1'),
      inProject: (project: string) => loadThreads('project = ?', project),
      atPath: (project: string, path: string) => loadThreads('project = ? AND path = ?', project, path),
      create: (thread: NewThread) => insertThread(thread),
      reply(threadId: string, authorId: string, body: string, files: StoredFile[]) {
        insertReply(threadId, authorId, body, files)
      },
      setResolved(id: string, resolved: boolean) {
        query.setResolved.run(resolved ? 1 : 0, id)
      },
      delete(id: string) {
        query.deleteThread.run(id)
      },
    },
    files: {
      byId(id: string) {
        const row = query.file.get(id)
        return row ? { name: row.name, mediaType: row.media_type, bytes: row.bytes } : null
      },
    },
  }
}
