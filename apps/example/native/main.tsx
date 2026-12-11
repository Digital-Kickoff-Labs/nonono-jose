import { useEffect, useState } from 'react'
import { AppRegistry } from 'react-native'
import type { TokenStorage } from '@digital-kickoff-labs/nonono-jose-js'
import { App } from './App'
import { ThreadScreenDemo } from './thread-screen-demo'

const storage: TokenStorage = {
  getItem: (key) => sessionStorage.getItem(key),
  setItem: (key, value) => sessionStorage.setItem(key, value),
  removeItem: (key) => sessionStorage.removeItem(key),
}

function WebApp() {
  const serverUrl = `${location.protocol}//${location.hostname}:4000`
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const follow = () => setHash(location.hash)
    addEventListener('hashchange', follow)
    return () => removeEventListener('hashchange', follow)
  }, [])
  if (hash.startsWith('#thread-screen')) return <ThreadScreenDemo key={hash} serverUrl={serverUrl} storage={storage} inline={hash !== '#thread-screen-modal'} />
  return <App serverUrl={serverUrl} storage={storage} />
}

AppRegistry.registerComponent('demo', () => WebApp)
AppRegistry.runApplication('demo', { rootTag: document.getElementById('root') as never, initialProps: {} })
