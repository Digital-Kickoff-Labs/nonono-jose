import { MAX_ATTACHMENT_BYTES, MAX_ATTACHMENTS, MAX_SCREENSHOT_BYTES } from '@digital-kickoff-labs/nonono-jose-js'
import { HttpError } from './http'

export type StoredFile = { kind: 'screenshot' | 'attachment'; name: string; mediaType: string; bytes: Uint8Array }
export type UploadForm = { get(name: string): unknown; getAll(name: string): unknown[] }
type Upload = { name: string; size: number; arrayBuffer(): Promise<ArrayBuffer> }

function isUpload(value: unknown): value is Upload {
  return !!value && typeof value === 'object' && 'arrayBuffer' in value && typeof (value as { arrayBuffer?: unknown }).arrayBuffer === 'function'
}

export function formString(form: UploadForm, key: string) {
  const value = form.get(key)
  return typeof value === 'string' ? value : ''
}

export function safeName(name: string, fallback: string) {
  const base = name.split(/[/\\]/).pop()?.replace(/[^\w.\- ()À-ɏ]+/g, '_').slice(0, 80)
  return base && base !== '.' && base !== '..' ? base : fallback
}

function hasMagic(bytes: Uint8Array, magic: string, offset = 0) {
  return [...magic].every((char, index) => bytes[offset + index] === char.charCodeAt(0))
}

/** Sniffed from the bytes: the declared type and the file name are never trusted. */
export function imageType(bytes: Uint8Array) {
  if (bytes.length >= 8 && hasMagic(bytes, '\x89PNG')) return 'image/png'
  if (hasMagic(bytes, '\xff\xd8\xff')) return 'image/jpeg'
  if (bytes.length >= 6 && hasMagic(bytes, 'GIF')) return 'image/gif'
  if (hasMagic(bytes, 'RIFF') && hasMagic(bytes, 'WEBP', 8)) return 'image/webp'
  return null
}

export function attachmentType(bytes: Uint8Array) {
  const image = imageType(bytes)
  if (image) return { mediaType: image, fallbackName: 'image' }
  if (hasMagic(bytes, '%PDF-')) return { mediaType: 'application/pdf', fallbackName: 'document.pdf' }
  if (hasMagic(bytes, 'PK\x03\x04')) return { mediaType: 'application/zip', fallbackName: 'archive.zip' }
  if (!bytes.includes(0)) return { mediaType: 'text/plain', fallbackName: 'fichier.txt' }
  return null
}

async function readBytes(file: Upload, max: number) {
  const tooBig = new HttpError(400, `Fichier trop lourd (${Math.round(max / (1024 * 1024))} Mo maximum).`)
  if (file.size > max) throw tooBig
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (bytes.byteLength > max) throw tooBig
  return bytes
}

async function readScreenshot(file: Upload): Promise<StoredFile> {
  const bytes = await readBytes(file, MAX_SCREENSHOT_BYTES)
  const type = imageType(bytes)
  if (!type) throw new HttpError(400, 'La capture doit être une image PNG, JPEG, GIF ou WebP.')
  return { kind: 'screenshot', name: `capture.${type.split('/')[1]}`, mediaType: type, bytes }
}

async function readAttachment(file: Upload): Promise<StoredFile> {
  const bytes = await readBytes(file, MAX_ATTACHMENT_BYTES)
  const type = attachmentType(bytes)
  if (!type) throw new HttpError(400, 'Type de fichier non accepté. Images, PDF, ZIP et texte uniquement.')
  return { kind: 'attachment', name: safeName(file.name, type.fallbackName), mediaType: type.mediaType, bytes }
}

export async function uploadsFrom(form: UploadForm | null) {
  if (!form) return []
  const stored: StoredFile[] = []
  const screenshot = form.get('screenshot')
  if (isUpload(screenshot) && screenshot.size > 0) stored.push(await readScreenshot(screenshot))
  const files = form.getAll('files').filter((entry): entry is Upload => isUpload(entry) && entry.size > 0)
  if (files.length > MAX_ATTACHMENTS) throw new HttpError(400, `${MAX_ATTACHMENTS} fichiers maximum par commentaire.`)
  for (const file of files) stored.push(await readAttachment(file))
  return stored
}
