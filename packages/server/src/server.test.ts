import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { createApi, type ServerEvent } from '@digital-kickoff-labs/nonono-jose-js'
import { createServer } from './index'

const codes = new Map<string, string>()
const webhookCalls: unknown[] = []

const webhook = Bun.serve({
  port: 0,
  async fetch(request) {
    webhookCalls.push(await request.json())
    return new Response(null, { status: 204 })
  },
})

const serverWith = (aiWebhookUrl: string) =>
  createServer({
    port: 0,
    dbPath: ':memory:',
    adminDomain: 'example.com',
    aiWebhookUrl,
    sendCode: async (to, code) => {
      codes.set(to.email, code)
    },
  })
const server = serverWith(webhook.url.href)
const url = server.url.href

async function signIn(name: string, email: string, serverUrl = url) {
  const anonymous = createApi(serverUrl, () => null)
  await anonymous.requestCode(name, email)
  const { token, user } = await anonymous.verifyCode(email, codes.get(email.toLowerCase())!)
  return { token, user, api: createApi(serverUrl, () => token) }
}

let admin: Awaited<ReturnType<typeof signIn>>
let guest: Awaited<ReturnType<typeof signIn>>

beforeAll(async () => {
  admin = await signIn('Anthony', 'Anthony@Example.COM')
  guest = await signIn('Claire', 'claire@acme.test')
})

afterAll(() => {
  server.stop(true)
  webhook.stop(true)
})

describe('identification par code e-mail', () => {
  test('le domaine example.com donne le rôle admin, les autres restent user', () => {
    expect(admin.user).toMatchObject({ name: 'Anthony', email: 'anthony@example.com', role: 'admin' })
    expect(guest.user.role).toBe('user')
    expect(guest.user.avatar).toBeNull()
  })

  test('un code faux est refusé, puis bloqué après cinq essais', async () => {
    const api = createApi(url, () => null)
    await api.requestCode('Paul', 'paul@example.com')
    for (let attempt = 0; attempt < 5; attempt++) {
      await expect(api.verifyCode('paul@example.com', 'nope')).rejects.toMatchObject({ status: 400 })
    }
    await expect(api.verifyCode('paul@example.com', codes.get('paul@example.com')!)).rejects.toMatchObject({ status: 429 })
  })

  test('un second code dans les 30 secondes est refusé', async () => {
    const api = createApi(url, () => null)
    await api.requestCode('Léa', 'lea@example.com')
    await expect(api.requestCode('Léa', 'lea@example.com')).rejects.toMatchObject({ status: 429 })
  })

  test('sans token, les routes protégées répondent 401', async () => {
    await expect(createApi(url, () => 'invalid').me()).rejects.toMatchObject({ status: 401 })
  })

  test('la photo envoyée à l’identification est celle du commentaire', async () => {
    const photo =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
    const anonymous = createApi(url, () => null)
    await anonymous.requestCode('Noa', 'noa@example.com', photo)
    const session = await anonymous.verifyCode('noa@example.com', codes.get('noa@example.com')!)
    expect(session.user.avatar).toBe(photo)
    const api = createApi(url, () => session.token)
    const thread = await api.createThread('photos', '/', { x: 0, y: 0 }, 'avec ma photo')
    expect(thread.author.avatar).toBe(photo)
    expect(thread.messages[0]!.author.avatar).toBe(photo)
    expect((await api.me()).avatar).toBe(photo)
  })

  test('une photo peut être ajoutée après la connexion', async () => {
    const photo =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
    const session = await signIn('Inès', 'ines@example.com')
    expect(session.user.avatar).toBeNull()
    const updated = await session.api.updateAvatar(photo)
    expect(updated.avatar).toBe(photo)
    const thread = await session.api.createThread('profil', '/', { x: 0.2, y: 0.2 }, 'ma photo')
    expect(thread.author.avatar).toBe(photo)
    await expect(session.api.updateAvatar('pas-une-image')).rejects.toMatchObject({ status: 400 })
    await expect(createApi(url, () => null).updateAvatar(photo)).rejects.toMatchObject({ status: 401 })
  })

  test('une image qui n’est pas une photo est refusée', async () => {
    await expect(createApi(url, () => null).requestCode('Noa', 'bad-image@example.com', 'data:text/plain;base64,YQ==')).rejects.toMatchObject({ status: 400 })
  })

  test('la déconnexion invalide le token', async () => {
    const session = await signIn('Temp', 'temp@example.com')
    await session.api.logout()
    await expect(session.api.me()).rejects.toMatchObject({ status: 401 })
  })
})

describe('fils de discussion', () => {
  test('création, réponse, résolution, visibles par tous', async () => {
    const thread = await guest.api.createThread('demo', '/pricing', { selector: '#plan', x: 0.5, y: 2 }, 'Le prix est faux')
    expect(thread.anchor).toEqual({ selector: '#plan', x: 0.5, y: 1 })
    const native = await guest.api.createThread('demo', '/planning', { label: 'Planning › Slot [testID=slot]', x: 0.1, y: 0.2 }, 'Créneau')
    expect(native.anchor).toEqual({ label: 'Planning › Slot [testID=slot]', x: 0.1, y: 0.2 })
    await admin.api.reply(thread.id, 'Corrigé')
    const resolved = await guest.api.setResolved(thread.id, true)
    expect(resolved.resolved).toBe(true)
    const [listed] = await admin.api.threads('demo')
    expect(listed!.messages.map((message) => [message.author.name, message.body])).toEqual([
      ['Claire', 'Le prix est faux'],
      ['Anthony', 'Corrigé'],
    ])
  })

  test('un user ne supprime pas le fil d’un autre, un admin si', async () => {
    const thread = await admin.api.createThread('demo', '/', { x: 0, y: 0 }, 'Fil admin')
    await expect(guest.api.deleteThread(thread.id)).rejects.toMatchObject({ status: 403 })
    const own = await guest.api.createThread('demo', '/', { x: 0, y: 0 }, 'Fil de Claire')
    await admin.api.deleteThread(own.id)
    await guest.api.deleteThread((await guest.api.createThread('demo', '/', { x: 0, y: 0 }, 'à moi')).id)
    expect((await guest.api.threads('demo', '/')).map((t) => t.messages[0]!.body)).not.toContain('Fil de Claire')
  })

  test('un admin liste tous les fils du projet, un user reçoit 403', async () => {
    await guest.api.createThread('inbox', '/accueil', { x: 0, y: 0 }, 'sur l’accueil')
    await admin.api.createThread('inbox', '/tarifs', { x: 0.2, y: 0.2 }, 'sur les tarifs')
    const all = await admin.api.threads('inbox')
    expect(all.map((thread) => [thread.path, thread.messages[0]!.body]).sort()).toEqual([
      ['/accueil', 'sur l’accueil'],
      ['/tarifs', 'sur les tarifs'],
    ])
    await expect(guest.api.threads('inbox')).rejects.toMatchObject({ status: 403 })
    expect((await guest.api.threads('inbox', '/accueil')).map((thread) => thread.path)).toEqual(['/accueil'])
  })

  test('un admin liste les fils de tous les projets, un user reçoit 403, un anonyme 401', async () => {
    await admin.api.createThread('autre-projet', '/', { x: 0, y: 0 }, 'ailleurs')
    const projects = new Set((await admin.api.allThreads()).map((thread) => thread.project))
    expect(projects.has('inbox') && projects.has('autre-projet')).toBe(true)
    await expect(guest.api.allThreads()).rejects.toMatchObject({ status: 403 })
    await expect(createApi(url, () => null).allThreads()).rejects.toMatchObject({ status: 401 })
  })

  test('un message vide est refusé', async () => {
    await expect(guest.api.createThread('demo', '/', { x: 0, y: 0 }, '   ')).rejects.toMatchObject({ status: 400 })
  })
})

describe('clé API', () => {
  const apiKey = 'k'.repeat(32)
  const keyed = createServer({ port: 0, dbPath: ':memory:', apiKeys: `marcel=${apiKey}`, sendCode: async (to, code) => void codes.set(to.email, code) })
  const keyedApi = (token: string) => createApi(keyed.url.href, () => token)

  let reviewer: Awaited<ReturnType<typeof signIn>>

  beforeAll(async () => {
    reviewer = await signIn('Anthony', 'anthony@example.com', keyed.url.href)
  })
  afterAll(() => keyed.stop(true))

  test('la clé identifie son compte admin et lit tous les fils', async () => {
    const thread = await reviewer.api.createThread('demo', '/', { x: 0, y: 0 }, 'Bouton cassé')
    expect(await keyedApi(apiKey).me()).toMatchObject({ name: 'marcel', email: 'api-marcel@example.com', role: 'admin' })
    expect((await keyedApi(apiKey).allThreads()).map((t) => t.id)).toEqual([thread.id])
  })

  test('la clé est en lecture seule', async () => {
    const thread = await reviewer.api.createThread('demo', '/', { x: 0, y: 0 }, 'À garder')
    const readOnly = { status: 403 }
    await expect(keyedApi(apiKey).createThread('demo', '/', { x: 0, y: 0 }, 'Injection')).rejects.toMatchObject(readOnly)
    await expect(keyedApi(apiKey).setResolved(thread.id, true)).rejects.toMatchObject(readOnly)
    await expect(keyedApi(apiKey).deleteThread(thread.id)).rejects.toMatchObject(readOnly)
    expect((await reviewer.api.allThreads()).find((t) => t.id === thread.id)?.resolved).toBe(false)
  })

  test('le compte de la clé est relu à chaque requête', async () => {
    const session = await signIn('Marcel', 'api-marcel@example.com', keyed.url.href)
    expect(session.user.name).toBe('Marcel')
    expect(await keyedApi(apiKey).me()).toMatchObject({ name: 'Marcel' })
  })

  test('les sessions par code fonctionnent toujours à côté des clés', async () => {
    const visitor = await signIn('Claire', 'claire@acme.test', keyed.url.href)
    expect(await visitor.api.me()).toMatchObject({ email: 'claire@acme.test', role: 'user' })
  })

  test('une autre clé reste refusée', async () => {
    await expect(keyedApi('x'.repeat(32)).allThreads()).rejects.toMatchObject({ status: 401 })
  })

  test('une clé :reply répond dans un fil, le résout ou le rouvre, et rien d’autre', async () => {
    const replyKey = 'r'.repeat(32)
    const replying = createServer({ port: 0, dbPath: ':memory:', apiKeys: `anthony:reply=${replyKey}`, sendCode: async (to, code) => void codes.set(to.email, code) })
    try {
      const author = await signIn('Guillaume', 'guillaume@acme.test', replying.url.href)
      const thread = await author.api.createThread('acme', '/', { x: 0, y: 0 }, 'Le zéro ne s’efface pas')
      const agent = createApi(replying.url.href, () => replyKey)
      const replied = await agent.reply(thread.id, 'Corrigé, tu me confirmes ?')
      expect(replied.messages.at(-1)).toMatchObject({ body: 'Corrigé, tu me confirmes ?', author: { email: 'api-anthony@example.com' } })
      expect(await agent.setResolved(thread.id, true)).toMatchObject({ resolved: true })
      expect(await agent.setResolved(thread.id, false)).toMatchObject({ resolved: false })
      const limited = { status: 403 }
      await expect(agent.createThread('acme', '/', { x: 0, y: 0 }, 'Injection')).rejects.toMatchObject(limited)
      await expect(agent.deleteThread(thread.id)).rejects.toMatchObject(limited)
      await expect(agent.sendAiNotes('acme', '# Notes')).rejects.toMatchObject(limited)
      await expect(agent.updateAvatar('')).rejects.toMatchObject(limited)
      await expect(agent.logout()).rejects.toMatchObject(limited)
      expect((await agent.allThreads()).find((t) => t.id === thread.id)).toMatchObject({ resolved: false, messages: { length: 2 } })
    } finally {
      replying.stop(true)
    }
  })

  test('une clé sans :reply ne peut ni répondre ni résoudre', async () => {
    const thread = await reviewer.api.createThread('demo', '/', { x: 0, y: 0 }, 'Sans réponse')
    await expect(keyedApi(apiKey).reply(thread.id, 'Injection')).rejects.toMatchObject({ status: 403 })
    await expect(keyedApi(apiKey).setResolved(thread.id, true)).rejects.toMatchObject({ status: 403 })
  })

  test('une clé mal formée empêche le démarrage', () => {
    expect(() => createServer({ port: 0, dbPath: ':memory:', apiKeys: 'marcel=court', sendCode: async () => {} })).toThrow('32 caractères')
  })
})

describe('capture et fichiers', () => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')

  test('le commentaire garde la capture et les fichiers déposés', async () => {
    const thread = await guest.api.createThread('pieces', '/match', { selector: '#hero-title', x: 0.2, y: 0.4 }, 'La couleur a changé', {
      screenshot: new File([png], 'capture.png', { type: 'image/png' }),
      files: [new File([png], 'maquette.png', { type: 'image/png' }), new File(['voir pièce jointe'], 'note.txt', { type: 'text/plain' })],
    })
    const message = thread.messages[0]!
    expect(message.screenshot).toMatch(/^\/files\/[0-9a-f-]{36}$/i)
    expect(message.attachments.map((file) => [file.name, file.type])).toEqual([
      ['maquette.png', 'image/png'],
      ['note.txt', 'text/plain'],
    ])

    const shot = await fetch(new URL(message.screenshot!, url))
    expect(shot.status).toBe(200)
    expect(shot.headers.get('content-type')).toBe('image/png')
    expect(new Uint8Array(await shot.arrayBuffer())).toEqual(png)

    const note = await fetch(new URL(message.attachments[1]!.url, url))
    expect(await note.text()).toBe('voir pièce jointe')
    expect(note.headers.get('content-disposition')).toContain('attachment')

    await guest.api.deleteThread(thread.id)
    expect((await fetch(new URL(message.screenshot!, url))).status).toBe(404)
  })

  test('un fichier seul suffit, un type refusé non', async () => {
    const thread = await guest.api.createThread('pieces', '/', { x: 0, y: 0 }, '   ', {
      files: [new File(['seul'], 'seul.txt', { type: 'text/plain' })],
    })
    expect(thread.messages[0]!.body).toBe('')
    expect(thread.messages[0]!.attachments).toHaveLength(1)
    const binary = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7])
    await expect(guest.api.createThread('pieces', '/', { x: 0, y: 0 }, 'non', { files: [new File([binary], 'x.bin', { type: 'application/octet-stream' })] })).rejects.toMatchObject({ status: 400 })
  })
})

describe('annotations IA', () => {
  test('réservé aux admins, relayé au webhook avec l’auteur', async () => {
    await expect(guest.api.sendAiNotes('demo', '# x')).rejects.toMatchObject({ status: 403 })
    await admin.api.sendAiNotes('demo', '# Annotations')
    expect(webhookCalls.at(-1)).toEqual({ project: 'demo', markdown: '# Annotations', sentBy: 'Anthony <anthony@example.com>' })
  })

  test('chaque projet part vers son webhook, et un projet sans webhook est refusé', async () => {
    const scoped = serverWith(`autre=https://autre.test/hook, demo=${webhook.url.href}`)
    const unrouted = serverWith('autre=https://autre.test/hook')
    try {
      const viaScoped = await signIn('Anthony', 'anthony@example.com', scoped.url.href)
      await viaScoped.api.sendAiNotes('demo', '# Routé')
      expect(webhookCalls.at(-1)).toMatchObject({ project: 'demo', markdown: '# Routé' })

      const viaUnrouted = await signIn('Anthony', 'anthony@example.com', unrouted.url.href)
      await expect(viaUnrouted.api.sendAiNotes('demo', '# x')).rejects.toMatchObject({ status: 503, message: expect.stringContaining('« demo »') })
    } finally {
      scoped.stop(true)
      unrouted.stop(true)
    }
  })
})

describe('temps réel', () => {
  function connect(token: string, path: string) {
    const socket = new WebSocket(url.replace(/^http/, 'ws') + 'ws')
    const events: ServerEvent[] = []
    socket.onmessage = (message) => events.push(JSON.parse(String(message.data)))
    const opened = new Promise((resolve) => (socket.onopen = resolve)).then(() =>
      socket.send(JSON.stringify({ type: 'auth', token, project: 'live', path }))
    )
    const waitFor = async (predicate: (event: ServerEvent) => boolean) => {
      for (let i = 0; i < 100; i++) {
        const found = events.find(predicate)
        if (found) return found
        await Bun.sleep(10)
      }
      throw new Error('event not received')
    }
    return { socket, opened, waitFor }
  }

  test('présence, curseur et nouveau fil arrivent aux autres', async () => {
    const a = connect(admin.token, '/')
    await a.opened
    await a.waitFor((event) => event.type === 'ready')
    const b = connect(guest.token, '/')
    await b.opened
    const ready = await b.waitFor((event) => event.type === 'ready')
    expect(ready.type === 'ready' && ready.peers.map((peer) => peer.user.name)).toEqual(['Anthony'])

    const join = await a.waitFor((event) => event.type === 'join')
    b.socket.send(JSON.stringify({ type: 'cursor', x: 0.25, y: 420 }))
    expect(await a.waitFor((event) => event.type === 'cursor')).toMatchObject({ x: 0.25, y: 420, id: join.type === 'join' ? join.peer.id : '' })

    await guest.api.createThread('live', '/', { x: 0, y: 0 }, 'en direct')
    expect(await a.waitFor((event) => event.type === 'thread')).toMatchObject({ thread: { project: 'live' } })

    b.socket.close()
    expect(await a.waitFor((event) => event.type === 'leave')).toBeTruthy()
    a.socket.close()
  })

  test('un token invalide ferme la connexion', async () => {
    const socket = new WebSocket(url.replace(/^http/, 'ws') + 'ws')
    await new Promise((resolve) => (socket.onopen = resolve))
    const closed = new Promise<number>((resolve) => (socket.onclose = (event) => resolve(event.code)))
    socket.send(JSON.stringify({ type: 'auth', token: 'nope', project: 'live', path: '/' }))
    expect(await closed).toBe(4401)
  })
})

describe('envoi du code', () => {
  test('un échec Resend est renvoyé au formulaire, et un nouvel envoi reste possible', async () => {
    const failing = createServer({
      port: 0,
      dbPath: ':memory:',
      allowedOrigins: ['http://localhost:3000'],
      sendCode: async () => {
        throw new Error('Resend : API key is invalid')
      },
    })
    try {
      const api = createApi(failing.url.href, () => null)
      await expect(api.requestCode('Camille', 'camille@example.com')).rejects.toMatchObject({
        status: 502,
        message: 'Resend : API key is invalid',
      })
      const again = await fetch(new URL('/auth/request', failing.url), {
        method: 'POST',
        headers: { Origin: 'http://127.0.0.1:3000', 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Camille', email: 'camille@example.com' }),
      })
      expect(again.status).toBe(502)
      expect(again.headers.get('access-control-allow-origin')).toBe('http://127.0.0.1:3000')
      expect(await again.json()).toEqual({ error: 'Resend : API key is invalid' })

      const blocked = await fetch(new URL('/auth/request', failing.url), {
        method: 'POST',
        headers: { Origin: 'https://autre.exemple', 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Camille', email: 'camille@example.com' }),
      })
      expect(blocked.headers.get('access-control-allow-origin')).toBeNull()
    } finally {
      failing.stop(true)
    }
  })
})
