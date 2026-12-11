import { describe, expect, test } from 'bun:test'
import type { AiNote } from '@digital-kickoff-labs/nonono-jose-js'
import { withoutNotes } from './ai-notes'

const note = (id: string): AiNote => ({ id, comment: id, path: '/', createdAt: 0 }) as AiNote

describe('annotations IA', () => {
  test('après l’envoi, une note ajoutée pendant la requête reste dans le lot', () => {
    const sent = [note('a'), note('b')]
    const addedMeanwhile = note('c')
    expect(withoutNotes([...sent, addedMeanwhile], sent.map((item) => item.id))).toEqual([addedMeanwhile])
  })
})
