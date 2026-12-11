import { useState } from 'react'
import { errorMessage } from '../errors'
import { FilePickCancelled, fileToAvatar } from '../web/files'

/** The avatar data URL of a picked photo, or `null` when the picker was dismissed. */
export async function avatarFrom(source: Blob | Promise<Blob>) {
  try {
    return await fileToAvatar(await source)
  } catch (failure) {
    if (failure instanceof FilePickCancelled) return null
    throw failure
  }
}

/** Replaces the signed-in user's photo, keeping the last failure to show it. */
export function useAvatarChange(updateAvatar: (avatar: string) => Promise<unknown>) {
  const [error, setError] = useState<string | null>(null)

  async function change(source: Blob | Promise<Blob>) {
    try {
      const avatar = await avatarFrom(source)
      if (avatar === null) return
      await updateAvatar(avatar)
      setError(null)
    } catch (failure) {
      setError(errorMessage(failure))
    }
  }

  return { error, change }
}
