import { expect, test } from 'bun:test'
import { aiNotesToMarkdown } from './markdown'
import type { AiNote } from './types'

const box = { x: 0, y: 0, width: 10, height: 10 }
const note = (path: string, comment: string, extra: Partial<AiNote>): AiNote => ({ id: comment, createdAt: 0, path, comment, ...extra })

test('une ligne par annotation, regroupées par page dans l’ordre de première annotation', () => {
  const markdown = aiNotesToMarkdown('acme', [
    note('/customers', 'Titre trop\n  long', { target: { selector: 'main > h1', tag: 'h1', text: 'Clients', classes: 'a b', box } }),
    note('/schedule', 'Créneau qui déborde', { anchor: { x: 0.123, y: 0.5 } }),
    note('/customers', 'Bouton à droite', {
      target: { selector: 'button.new', tag: 'button', text: 'Un libellé beaucoup trop long pour tenir sur la ligne', classes: '', box },
    }),
  ])
  expect(markdown).toBe(
    [
      '# acme · 3 annotations IA',
      '',
      '## /customers',
      '1. `main > h1` « Clients » — Titre trop long',
      '2. `button.new` « Un libellé beaucoup trop long pour tenir… » — Bouton à droite',
      '',
      '## /schedule',
      '3. @12%,50% — Créneau qui déborde',
      '',
    ].join('\n')
  )
})

test('la citation est coupée entre deux caractères, jamais au milieu d’un emoji', () => {
  const text = `${'a'.repeat(39)}🙂 suite`
  const markdown = aiNotesToMarkdown('acme', [note('/', 'Emoji', { target: { selector: 'p', tag: 'p', text, classes: '', box } })])
  expect(markdown).toContain(`« ${'a'.repeat(39)}🙂… »`)
})

test('le repère natif garde son chemin de composants et le texte touché', () => {
  const selector = 'ArretImprevu › ClientPicker [testID=client-picker]'
  const markdown = aiNotesToMarkdown('acme', [note('/arret', 'Liste vide', { anchor: { x: 0.5, y: 0.4 }, target: { selector, tag: 'RN:View', text: 'Sélectionner un client', classes: '', box } })])
  expect(markdown).toContain('1. `ArretImprevu › ClientPicker [testID=client-picker]` « Sélectionner un client » — Liste vide')
})
