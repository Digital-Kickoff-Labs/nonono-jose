import type { TokenStorage } from '@digital-kickoff-labs/nonono-jose-js'
import { registerRootComponent } from 'expo'
import Constants from 'expo-constants'
import { getDocumentAsync } from 'expo-document-picker'
import { launchImageLibraryAsync } from 'expo-image-picker'
import { captureRef } from 'react-native-view-shot'
import { App } from './App'

const memory = new Map<string, string>()

const storage: TokenStorage = {
  getItem: (key) => memory.get(key) ?? null,
  setItem: (key, value) => {
    memory.set(key, value)
  },
  removeItem: (key) => {
    memory.delete(key)
  },
}

function devHost() {
  const hostUri = Constants.expoConfig?.hostUri ?? Constants.expoGoConfig?.debuggerHost
  return hostUri?.split(':')[0] || 'localhost'
}

function Root() {
  return <App serverUrl={`http://${devHost()}:4000`} storage={storage} captureRef={captureRef} getDocumentAsync={getDocumentAsync} launchImageLibraryAsync={launchImageLibraryAsync} />
}

registerRootComponent(Root)
