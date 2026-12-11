import { createContext, useContext, useMemo, useRef, type RefObject } from 'react'
import { Platform, type View } from 'react-native'
import { captureViewport, FilePickCancelled, pickAttachments } from '@digital-kickoff-labs/nonono-jose-client'
import { MAX_ATTACHMENTS, type NativeFile, type UploadFile } from '@digital-kickoff-labs/nonono-jose-js'
import { shoot } from './capture'

type CaptureOptions = { format: 'jpg'; quality: number; result: 'tmpfile' }

/** `captureRef` from react-native-view-shot, typed after the options the widget passes. */
export type CaptureRef = (view: RefObject<View | null>, options: CaptureOptions) => Promise<string>

/** `captureScreen` from react-native-view-shot: the whole window, native modals included. */
export type CaptureScreen = (options: CaptureOptions) => Promise<string>

const CAPTURE_OPTIONS: CaptureOptions = { format: 'jpg', quality: 0.72, result: 'tmpfile' }

/** `getDocumentAsync` from expo-document-picker. */
export type GetDocumentAsync = (options: { multiple: boolean; copyToCacheDirectory: boolean }) => Promise<{
  canceled: boolean
  assets: { uri: string; name: string; mimeType?: string; size?: number }[] | null
}>

/** `launchImageLibraryAsync` from expo-image-picker. */
export type LaunchImageLibraryAsync = (options: {
  mediaTypes: 'images'[]
  allowsMultipleSelection: boolean
  selectionLimit: number
  quality: number
}) => Promise<{
  canceled: boolean
  assets: { uri: string; fileName?: string | null; mimeType?: string; fileSize?: number }[] | null
}>

type DeviceTools = {
  /**
   * JPEG of the screen without the widget, or `null`: the comment then goes without one. `overScreen`: no full-screen
   * layer of the widget is up, so the whole window can be captured once the widget is hidden.
   */
  capture(highlight: Element | null, overScreen?: boolean): Promise<Blob | NativeFile | null>
  pickFiles(): Promise<UploadFile[]>
  /** From the photo library, where the phone's own screenshots land. Absent on the web and without the library. */
  pickImages?: () => Promise<NativeFile[]>
}

const webTools: DeviceTools = { capture: captureViewport, pickFiles: pickAttachments }
const DeviceContext = createContext<DeviceTools>(webTools)

export function useDevice() {
  return useContext(DeviceContext)
}

export const DeviceProvider = DeviceContext.Provider

type DeviceOptions = {
  captureRef?: CaptureRef
  captureScreen?: CaptureScreen
  getDocumentAsync?: GetDocumentAsync
  launchImageLibraryAsync?: LaunchImageLibraryAsync
  /** The widget's layers are views over the app, not native modals: hiding the widget hides them too. */
  inlineLayers: boolean
  /** Hides the widget while the window is captured. */
  setHidden: (hidden: boolean) => void
}

/**
 * The web keeps the DOM capture and the browser picker. On iOS and Android, the host passes the Expo Go
 * libraries: `captureScreen` covers the window with the widget hidden, `captureRef` only `appRef`, the host's views.
 */
export function useDeviceTools({ captureRef, captureScreen, getDocumentAsync, launchImageLibraryAsync, inlineLayers, setHidden }: DeviceOptions) {
  const appRef = useRef<View>(null)

  const tools = useMemo<DeviceTools>(() => {
    if (Platform.OS === 'web') return webTools
    return {
      async capture(_highlight, overScreen = false) {
        try {
          const uri = await shoot(overScreen || inlineLayers, {
            captureScreen: captureScreen && (() => captureScreen(CAPTURE_OPTIONS)),
            captureApp: () => (captureRef && appRef.current ? captureRef(appRef, CAPTURE_OPTIONS) : null),
            setHidden,
            nextFrames: () => nextFrames(2),
          })
          return uri ? { uri, name: 'capture.jpg', type: 'image/jpeg' } : null
        } catch (error) {
          console.error('[nonono-jose] capture de l’écran impossible', error)
          return null
        }
      },
      pickFiles: () => (getDocumentAsync ? pickDocuments(getDocumentAsync) : pickAttachments()),
      pickImages: launchImageLibraryAsync && (() => pickImages(launchImageLibraryAsync)),
    }
  }, [captureRef, captureScreen, getDocumentAsync, inlineLayers, launchImageLibraryAsync, setHidden])

  return { appRef, tools }
}

/** Lets the hidden widget reach the screen before the capture. */
function nextFrames(count: number) {
  return new Promise<void>((resolve) => {
    const step = (left: number) => (left ? requestAnimationFrame(() => step(left - 1)) : resolve())
    step(count)
  })
}

async function pickDocuments(getDocumentAsync: GetDocumentAsync): Promise<NativeFile[]> {
  const result = await getDocumentAsync({ multiple: true, copyToCacheDirectory: true })
  if (result.canceled || !result.assets?.length) throw new FilePickCancelled()
  return result.assets.map((asset) => ({ uri: asset.uri, name: asset.name, type: asset.mimeType ?? 'application/octet-stream', size: asset.size }))
}

async function pickImages(launchImageLibraryAsync: LaunchImageLibraryAsync): Promise<NativeFile[]> {
  // HEIC photos come back as JPEG; screenshots stay PNG. Both are accepted by the server.
  const result = await launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: MAX_ATTACHMENTS, quality: 0.8 })
  if (result.canceled || !result.assets?.length) throw new FilePickCancelled()
  return result.assets.map((asset, index) => {
    const type = asset.mimeType ?? 'image/jpeg'
    return { uri: asset.uri, name: asset.fileName ?? `image-${index + 1}.${type.split('/')[1]}`, type, size: asset.fileSize }
  })
}
