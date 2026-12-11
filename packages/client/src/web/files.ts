/** The file picker closed without a file. */
export class FilePickCancelled extends Error {}

type PickOptions = { accept?: string; multiple?: boolean; unavailable: string }

/** Opens the browser's file picker. `unavailable` is the error outside a browser. */
function pickFiles({ accept, multiple = false, unavailable }: PickOptions): Promise<File[]> {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error(unavailable))
      return
    }
    const input = document.createElement('input')
    input.type = 'file'
    input.multiple = multiple
    if (accept) input.accept = accept
    let settled = false
    const finish = (files: File[]) => {
      if (settled) return
      settled = true
      if (files.length) resolve(files)
      else reject(new FilePickCancelled())
    }
    input.onchange = () => finish([...(input.files ?? [])])
    // Nothing fires when the picker is dismissed; the page getting focus back is the signal.
    window.addEventListener('focus', () => setTimeout(() => finish([]), 400), { once: true })
    input.click()
  })
}

export function pickImageFile() {
  return pickFiles({ accept: 'image/*', unavailable: 'Ajoutez une photo depuis un navigateur.' }).then((files) => files[0]!)
}

export function pickAttachments() {
  return pickFiles({ multiple: true, unavailable: 'Joignez un fichier depuis le navigateur de la démo.' })
}

const AVATAR_SIZE = 128

/** Crops the photo to a square JPEG data URL, small enough to travel with the sign-in request. */
export function fileToAvatar(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Choisissez une image.'))
      return
    }
    if (typeof document === 'undefined') {
      reject(new Error('Ajoutez une photo depuis un navigateur.'))
      return
    }
    const image = new Image()
    const url = URL.createObjectURL(file)
    const fail = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Image illisible.'))
    }
    image.onerror = fail
    image.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = AVATAR_SIZE
      canvas.height = AVATAR_SIZE
      const context = canvas.getContext('2d')
      if (!context || !image.width || !image.height) return fail()
      const scale = Math.max(AVATAR_SIZE / image.width, AVATAR_SIZE / image.height)
      const width = image.width * scale
      const height = image.height * scale
      context.drawImage(image, (AVATAR_SIZE - width) / 2, (AVATAR_SIZE - height) / 2, width, height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.85))
    }
    image.src = url
  })
}
