import { MAX_MESSAGE_LENGTH, parseAvatar, type Anchor } from '@digital-kickoff-labs/nonono-jose-js'
import { HttpError } from './http'

export function text(value: unknown, field: string, max: number) {
  if (typeof value !== 'string' || !value.trim()) throw new HttpError(400, `Champ « ${field} » manquant.`)
  if (value.length > max) throw new HttpError(400, `Champ « ${field} » trop long (${max} caractères maximum).`)
  return value.trim()
}

export function email(value: unknown) {
  return text(value, 'e-mail', 254).toLowerCase()
}

/** A message may be empty when files carry the comment. */
export function messageText(value: unknown, optional: boolean) {
  if (typeof value !== 'string' || !value.trim()) {
    if (optional) return ''
    throw new HttpError(400, 'Champ « message » manquant.')
  }
  if (value.length > MAX_MESSAGE_LENGTH) throw new HttpError(400, `Champ « message » trop long (${MAX_MESSAGE_LENGTH} caractères maximum).`)
  return value.trim()
}

export function avatarField(value: unknown) {
  try {
    return parseAvatar(value)
  } catch (error) {
    throw new HttpError(400, error instanceof Error ? error.message : 'Image invalide.')
  }
}

function ratio(value: unknown) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new HttpError(400, 'Position invalide.')
  return Math.min(1, Math.max(0, value))
}

export function parseAnchor(value: unknown): Anchor {
  const raw = (value ?? {}) as Record<string, unknown>
  const anchor: Anchor = { x: ratio(raw.x), y: ratio(raw.y) }
  if (raw.selector !== undefined) anchor.selector = text(raw.selector, 'selector', 1000)
  if (raw.label !== undefined) anchor.label = text(raw.label, 'label', 1000)
  return anchor
}

/** Multipart forms send the anchor as a JSON string, JSON bodies as an object. */
export function anchorValue(value: unknown): Anchor {
  if (typeof value !== 'string') return parseAnchor(value)
  try {
    return parseAnchor(JSON.parse(value) as unknown)
  } catch (error) {
    if (error instanceof HttpError) throw error
    throw new HttpError(400, 'Position invalide.')
  }
}
