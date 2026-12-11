import { describe, expect, test } from 'bun:test'
import type { Peer, Thread, User } from '@digital-kickoff-labs/nonono-jose-js'
import { applyPresence } from './presence'
import { listThreads, removeThread, upsertThread, withUserAvatar } from './threads'

const claire: User = { id: 'u1', name: 'Claire', email: 'claire@example.com', role: 'user', avatar: null }
const peer: Peer = { id: 'p1', user: claire, path: '/' }

describe('présence', () => {
  test('arrivée, curseur, changement de page puis départ', () => {
    let peers = applyPresence(new Map(), { type: 'ready', self: 'me', peers: [] })
    peers = applyPresence(peers, { type: 'join', peer })
    peers = applyPresence(peers, { type: 'cursor', id: 'p1', x: 0.5, y: 120 })
    expect(peers.get('p1')?.cursor).toEqual({ x: 0.5, y: 120 })
    peers = applyPresence(peers, { type: 'path', id: 'p1', path: '/tarifs' })
    expect(peers.get('p1')).toMatchObject({ path: '/tarifs', cursor: undefined })
    expect(applyPresence(peers, { type: 'cursor', id: 'inconnu', x: 0, y: 0 })).toBe(peers)
    expect(applyPresence(peers, { type: 'leave', id: 'p1' }).size).toBe(0)
  })
})

describe('fils', () => {
  const thread: Thread = {
    id: 't1',
    project: 'demo',
    path: '/',
    anchor: { x: 0, y: 0 },
    author: claire,
    resolved: false,
    createdAt: 0,
    messages: [{ id: 'm1', author: claire, body: 'Bonjour', createdAt: 0, screenshot: null, attachments: [] }],
  }

  test('la portée all appelle allThreads pour un admin, rien pour un user', async () => {
    const api = { threads: async () => [], allThreads: async () => [thread] }
    expect(await listThreads(api, { project: '', path: '/', scope: 'all', isAdmin: true })).toEqual([thread])
    expect(listThreads(api, { project: '', path: '/', scope: 'all', isAdmin: false })).toBeNull()
  })

  test('un fil reçu remplace sa version précédente, ou s’ajoute', () => {
    const resolved = { ...thread, resolved: true }
    expect(upsertThread([thread], resolved)).toEqual([resolved])
    expect(upsertThread([], thread)).toEqual([thread])
    expect(removeThread([thread], 't1')).toEqual([])
  })

  test('une nouvelle photo apparaît sur les fils et les messages de son auteur', () => {
    const [updated] = withUserAvatar([thread], { ...claire, avatar: 'data:image/png;base64,AA==' })
    expect(updated!.author.avatar).toBe('data:image/png;base64,AA==')
    expect(updated!.messages[0]!.author.avatar).toBe('data:image/png;base64,AA==')
  })
})
