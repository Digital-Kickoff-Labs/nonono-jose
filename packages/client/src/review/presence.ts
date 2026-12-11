import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CLOSE_CODES, websocketUrl, type ClientEvent, type Peer, type ServerEvent, type Thread, type User } from '@digital-kickoff-labs/nonono-jose-js'

const CURSOR_INTERVAL = 40
const RECONNECT_DELAY = 2000

type PresenceEvent = Extract<ServerEvent, { type: 'ready' | 'join' | 'leave' | 'path' | 'cursor' }>
type Peers = ReadonlyMap<string, Peer>

type PresenceOptions = {
  serverUrl: string
  project: string
  path: string
  token: string | null
  onThread: (thread: Thread) => void
  onThreadDeleted: (id: string) => void
}

/** The project's live socket: who is here, where their cursor is, and thread changes made by anyone. */
export function usePresence({ serverUrl, project, path, token, onThread, onThreadDeleted }: PresenceOptions) {
  const [peers, setPeers] = useState<Peers>(new Map())
  const socketRef = useRef<WebSocket | null>(null)
  const pathRef = useRef(path)
  pathRef.current = path
  const threadHandlers = useRef({ onThread, onThreadDeleted })
  threadHandlers.current = { onThread, onThreadDeleted }

  const send = useCallback((event: ClientEvent) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) socketRef.current.send(JSON.stringify(event))
  }, [])

  useEffect(() => {
    if (!token) return
    const sessionToken = token
    let closed = false
    let retry: ReturnType<typeof setTimeout> | undefined

    function connect() {
      const socket = new WebSocket(websocketUrl(serverUrl))
      socketRef.current = socket
      socket.onopen = () =>
        socket.send(JSON.stringify({ type: 'auth', token: sessionToken, project, path: pathRef.current } satisfies ClientEvent))
      socket.onmessage = (message) => {
        const event = JSON.parse(String(message.data)) as ServerEvent
        if (event.type === 'thread') threadHandlers.current.onThread(event.thread)
        else if (event.type === 'thread-deleted') threadHandlers.current.onThreadDeleted(event.id)
        else setPeers((current) => applyPresence(current, event))
      }
      socket.onclose = (event) => {
        setPeers(new Map())
        if (!closed && event.code !== CLOSE_CODES.unauthorized) retry = setTimeout(connect, RECONNECT_DELAY)
      }
    }

    connect()
    return () => {
      closed = true
      clearTimeout(retry)
      socketRef.current?.close()
      socketRef.current = null
    }
  }, [serverUrl, project, token])

  useEffect(() => send({ type: 'path', path }), [path, send])

  const lastCursorAt = useRef(0)
  const sendCursor = useCallback(
    (x: number, y: number) => {
      const now = Date.now()
      if (now - lastCursorAt.current < CURSOR_INTERVAL) return
      lastCursorAt.current = now
      send({ type: 'cursor', x, y })
    },
    [send]
  )

  const refreshUser = useCallback((user: User) => {
    setPeers((current) => new Map([...current].map(([id, peer]) => [id, peer.user.id === user.id ? { ...peer, user: { ...peer.user, avatar: user.avatar } } : peer])))
  }, [])

  const list = useMemo(() => [...peers.values()], [peers])
  return { peers: list, sendCursor, refreshUser }
}

export function applyPresence(peers: Peers, event: PresenceEvent): Peers {
  switch (event.type) {
    case 'ready':
      return new Map(event.peers.map((peer) => [peer.id, peer]))
    case 'join':
      return new Map(peers).set(event.peer.id, event.peer)
    case 'leave': {
      const next = new Map(peers)
      next.delete(event.id)
      return next
    }
    case 'path':
    case 'cursor': {
      const peer = peers.get(event.id)
      if (!peer) return peers
      const moved = event.type === 'path' ? { ...peer, path: event.path, cursor: undefined } : { ...peer, cursor: { x: event.x, y: event.y } }
      return new Map(peers).set(peer.id, moved)
    }
  }
}
