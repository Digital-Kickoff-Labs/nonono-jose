import { describe, expect, test } from 'bun:test'
import type { Thread } from './types'
import { byOpenThenNewest, excerpt, groupThreadsByPath, initials, pluralize, replyLabel, threadPreview } from './format'

const author = { id: 'u1', name: 'Claire', email: 'claire@example.com', role: 'user' as const, avatar: null }

function thread(id: string, path: string, resolved: boolean, createdAt: number, body = ''): Thread {
  return {
    id,
    project: 'demo',
    path,
    anchor: { x: 0, y: 0 },
    author,
    resolved,
    createdAt,
    messages: [{ id: `${id}-m`, author, body, createdAt, screenshot: null, attachments: [] }],
  }
}

describe('libellés', () => {
  test('initiales et pluriels', () => {
    expect(initials('anthony  de lasserre')).toBe('AD')
    expect(pluralize(1, 'ouvert', 'ouverts')).toBe('1 ouvert')
    expect(pluralize(0, 'ouvert', 'ouverts')).toBe('0 ouverts')
    expect([0, 1, 3].map(replyLabel)).toEqual(['Aucune réponse', '1 réponse', '3 réponses'])
  })

  test('un extrait tient sur une ligne de 140 caractères', () => {
    expect(excerpt('  deux\n lignes ')).toBe('deux lignes')
    const long = excerpt('a'.repeat(200))
    expect(long).toHaveLength(140)
    expect(long.endsWith('…')).toBe(true)
  })

  test('l’aperçu d’un fil sans texte montre sa pièce jointe ou sa capture', () => {
    const shot = thread('t', '/', false, 0)
    shot.messages[0]!.screenshot = '/files/x'
    expect(threadPreview(shot)).toBe('Capture d’écran')
    expect(threadPreview(thread('t', '/', false, 0, 'Bonjour'))).toBe('Bonjour')
  })
})

describe('groupThreadsByPath', () => {
  test('pages triées, fils ouverts d’abord puis du plus récent au plus ancien', () => {
    const groups = groupThreadsByPath([
      thread('a', '/tarifs', true, 3),
      thread('b', '/accueil', false, 1),
      thread('c', '/tarifs', false, 1),
      thread('d', '/tarifs', false, 2),
    ])
    expect(groups.map((group) => [group.path, group.threads.map((item) => item.id)])).toEqual([
      ['/accueil', ['b']],
      ['/tarifs', ['d', 'c', 'a']],
    ])
  })
})

describe('byOpenThenNewest', () => {
  test('ouvert récent, puis ouvert ancien, puis résolu récent', () => {
    const sorted = [thread('resolved', '/', true, 3), thread('old', '/', false, 1), thread('recent', '/', false, 2)].sort(byOpenThenNewest)
    expect(sorted.map((item) => item.id)).toEqual(['recent', 'old', 'resolved'])
  })
})
