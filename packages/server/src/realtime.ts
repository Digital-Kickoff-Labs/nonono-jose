import type { ServerWebSocket } from 'bun'
import { CLOSE_CODES, type ClientEvent, type Peer, type ServerEvent, type User } from '@digital-kickoff-labs/nonono-jose-js'

export type SocketData = { id: string; user?: User; project?: string }
export type Broadcast = (project: string, event: ServerEvent) => void
type Socket = ServerWebSocket<SocketData>

export const projectTopic = (project: string) => `project:${project}`

const encode = (event: ServerEvent) => JSON.stringify(event)

/** Who is where in each project. A socket joins a room by sending `auth` first. */
export function createPresence(userForToken: (token: string) => User | null, broadcast: Broadcast) {
  const rooms = new Map<string, Map<string, Peer>>()
  const room = (project: string) => rooms.get(project) ?? rooms.set(project, new Map()).get(project)!
  const unauthorized = (ws: Socket) => ws.close(CLOSE_CODES.unauthorized, 'unauthorized')

  function join(ws: Socket, event: Extract<ClientEvent, { type: 'auth' }>) {
    const user = typeof event.token === 'string' ? userForToken(event.token) : null
    if (!user || typeof event.project !== 'string') return unauthorized(ws)
    const peer: Peer = { id: ws.data.id, user, path: String(event.path ?? '/') }
    const peers = room(event.project)
    ws.data.user = user
    ws.data.project = event.project
    ws.send(encode({ type: 'ready', self: peer.id, peers: [...peers.values()] }))
    peers.set(peer.id, peer)
    ws.subscribe(projectTopic(event.project))
    ws.publish(projectTopic(event.project), encode({ type: 'join', peer }))
  }

  function handle(ws: Socket, event: ClientEvent) {
    if (event.type === 'auth') return join(ws, event)
    const { project } = ws.data
    const peer = project ? rooms.get(project)?.get(ws.data.id) : undefined
    if (!project || !peer) return unauthorized(ws)
    if (event.type === 'path') {
      peer.path = String(event.path)
      peer.cursor = undefined
      ws.publish(projectTopic(project), encode({ type: 'path', id: peer.id, path: peer.path }))
    } else if (event.type === 'cursor' && Number.isFinite(event.x) && Number.isFinite(event.y)) {
      peer.cursor = { x: event.x, y: event.y }
      ws.publish(projectTopic(project), encode({ type: 'cursor', id: peer.id, x: event.x, y: event.y }))
    }
  }

  return {
    message(ws: Socket, raw: string | Buffer) {
      try {
        handle(ws, JSON.parse(String(raw)) as ClientEvent)
      } catch {
        ws.close(CLOSE_CODES.badMessage, 'bad message')
      }
    },
    close(ws: Socket) {
      const { project, id } = ws.data
      if (!project || !rooms.get(project)?.delete(id)) return
      broadcast(project, { type: 'leave', id })
    },
  }
}
