/** Past this, the comment goes without a capture rather than leaving the widget hidden. */
export const CAPTURE_TIMEOUT = 3000

type ShootOptions<T> = {
  /** The whole window: the widget is hidden first, then always shown again. */
  captureScreen?: () => Promise<T>
  /** The host's views only: the widget is not in them, nothing to hide. */
  captureApp?: () => Promise<T> | null
  setHidden: (hidden: boolean) => void
  nextFrames: () => Promise<void>
  timeout?: number
}

export async function shoot<T>(overScreen: boolean, { captureScreen, captureApp, setHidden, nextFrames, timeout = CAPTURE_TIMEOUT }: ShootOptions<T>) {
  if (captureScreen && overScreen) {
    setHidden(true)
    try {
      await nextFrames()
      return await withTimeout(captureScreen(), timeout)
    } finally {
      setHidden(false)
    }
  }
  return (await captureApp?.()) ?? null
}

function withTimeout<T>(promise: Promise<T>, ms: number) {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`capture : pas de réponse après ${ms} ms`)), ms)
    promise.then(resolve, reject).finally(() => clearTimeout(timer))
  })
}
