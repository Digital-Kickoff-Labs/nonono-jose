import type { Thread, User } from '@digital-kickoff-labs/nonono-jose-js'
import { HttpError, type JsonBody } from './http'
import type { Broadcast } from './realtime'
import type { Store } from './store'
import { formString, uploadsFrom, type UploadForm } from './uploads'
import { anchorValue, messageText, text } from './validate'

export type ThreadService = ReturnType<typeof createThreadService>

/** Reads a field from the multipart form when there is one, from the JSON body otherwise. */
const field = (body: JsonBody, form: UploadForm | null, key: string) => (form ? formString(form, key) : body[key])

/** Every write is broadcast to the project room so open pages update live. */
export function createThreadService(store: Store, broadcast: Broadcast) {
  function threadOrThrow(id: string) {
    const thread = store.threads.byId(id)
    if (!thread) throw new HttpError(404, 'Fil introuvable.')
    return thread
  }

  function published(thread: Thread) {
    broadcast(thread.project, { type: 'thread', thread })
    return thread
  }

  /** Without a path, the whole project: an admin inbox. */
  function list(user: User, project: string, path: string | null) {
    if (path !== null) return store.threads.atPath(project, text(path, 'path', 2000))
    if (user.role !== 'admin') throw new HttpError(403, 'Réservé aux admins.')
    return store.threads.inProject(project)
  }

  function listAll(user: User) {
    if (user.role !== 'admin') throw new HttpError(403, 'Réservé aux admins.')
    return store.threads.all()
  }

  async function create(user: User, project: string, body: JsonBody, form: UploadForm | null) {
    const files = await uploadsFrom(form)
    const path = text(field(body, form, 'path'), 'path', 2000)
    const anchor = anchorValue(field(body, form, 'anchor'))
    const message = messageText(field(body, form, 'body'), files.length > 0)
    const id = store.threads.create({ project, path, anchor, authorId: user.id, body: message, files })
    return published(threadOrThrow(id))
  }

  async function reply(user: User, threadId: string, body: JsonBody, form: UploadForm | null) {
    const files = await uploadsFrom(form)
    const message = messageText(field(body, form, 'body'), files.length > 0)
    threadOrThrow(threadId)
    store.threads.reply(threadId, user.id, message, files)
    return published(threadOrThrow(threadId))
  }

  function setResolved(threadId: string, body: JsonBody) {
    if (typeof body.resolved !== 'boolean') throw new HttpError(400, 'Champ « resolved » manquant.')
    threadOrThrow(threadId)
    store.threads.setResolved(threadId, body.resolved)
    return published(threadOrThrow(threadId))
  }

  function remove(user: User, threadId: string) {
    const thread = threadOrThrow(threadId)
    if (thread.author.id !== user.id && user.role !== 'admin') throw new HttpError(403, 'Seul l’auteur ou un admin peut supprimer ce fil.')
    store.threads.delete(threadId)
    broadcast(thread.project, { type: 'thread-deleted', id: threadId })
    return null
  }

  return { list, listAll, create, reply, setResolved, remove }
}
