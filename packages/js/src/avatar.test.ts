import { describe, expect, test } from 'bun:test'
import { parseAvatar } from './avatar'

const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='

describe('parseAvatar', () => {
  test('accepte une image, et l’absence de photo', () => {
    expect(parseAvatar(PNG)).toBe(PNG)
    expect(parseAvatar(null)).toBeNull()
    expect(parseAvatar('')).toBeNull()
  })

  test('refuse ce qui n’est pas une photo', () => {
    expect(() => parseAvatar('data:text/plain;base64,YQ==')).toThrow(/Image invalide/)
    expect(() => parseAvatar('https://example.com/a.png')).toThrow(/Image invalide/)
    expect(() => parseAvatar(`data:image/png;base64,${'A'.repeat(200_000)}`)).toThrow(/Image invalide/)
  })
})
