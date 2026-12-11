const DATA_URL = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/

export const AVATAR_MAX_CHARS = 200_000

/** `null` si aucune photo. Lève une erreur si la valeur n’est pas une image JPEG, PNG ou WebP. */
export function parseAvatar(value: unknown): string | null {
  if (value == null || value === '') return null
  if (typeof value !== 'string' || value.length > AVATAR_MAX_CHARS || !DATA_URL.test(value)) {
    throw new Error('Image invalide. Choisissez une photo JPEG, PNG ou WebP.')
  }
  return value
}
