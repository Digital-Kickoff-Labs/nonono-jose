import { afterEach, describe, expect, mock, test } from 'bun:test'
import { createApi } from './api'

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

function capture() {
  const calls: RequestInit[] = []
  globalThis.fetch = mock(async (_url: string | URL | Request, init?: RequestInit) => {
    calls.push(init!)
    return Response.json({ id: 't1' })
  }) as unknown as typeof fetch
  return calls
}

describe('envoi d’un commentaire', () => {
  test('sans fichier, en JSON', async () => {
    const calls = capture()
    await createApi('http://review.test/', () => 'token').reply('t1', 'Bonjour')
    expect(calls[0]!.headers).toEqual({ Authorization: 'Bearer token', 'Content-Type': 'application/json' })
    expect(JSON.parse(String(calls[0]!.body))).toEqual({ body: 'Bonjour' })
  })

  test('avec une capture et des fichiers, en multipart, ancre en JSON', async () => {
    const calls = capture()
    const screenshot = new Blob(['jpeg'], { type: 'image/jpeg' })
    const files = [new File(['note'], 'note.txt'), new File([], 'vide.txt')]
    await createApi('http://review.test', () => null).createThread('demo', '/', { x: 0.5, y: 0.5 }, 'Voir', { screenshot, files })
    const form = calls[0]!.body as FormData
    expect(form.get('anchor')).toBe('{"x":0.5,"y":0.5}')
    expect((form.get('screenshot') as File).name).toBe('capture.jpg')
    expect(form.getAll('files').map((file) => (file as File).name)).toEqual(['note.txt'])
  })

  test('un fichier natif vide est ignoré, une taille inconnue passe', async () => {
    const calls = capture()
    const files = [{ uri: 'file:///a.pdf', name: 'a.pdf', type: 'application/pdf' }, { uri: 'file:///b.pdf', name: 'b.pdf', type: 'application/pdf', size: 0 }]
    await createApi('http://review.test', () => null).reply('t1', '', { files })
    expect((calls[0]!.body as FormData).getAll('files')).toHaveLength(1)
  })
})
