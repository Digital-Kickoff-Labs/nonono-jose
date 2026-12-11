import type { TokenStorage } from '@digital-kickoff-labs/nonono-jose-js'
import { Conversations, NononoJose, type CaptureRef, type GetDocumentAsync, type LaunchImageLibraryAsync } from '@digital-kickoff-labs/nonono-jose-react-native'
import { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'

const TASKS = ['Préparer la présentation', 'Relire la maquette', 'Envoyer le compte rendu']

type AppProps = {
  serverUrl: string
  storage: TokenStorage
  /** Native only: the web demo captures and picks through the DOM. */
  captureRef?: CaptureRef
  getDocumentAsync?: GetDocumentAsync
  launchImageLibraryAsync?: LaunchImageLibraryAsync
}

export function App({ serverUrl, storage, captureRef, getDocumentAsync, launchImageLibraryAsync }: AppProps) {
  const [screen, setScreen] = useState('/tasks')
  const [inbox, setInbox] = useState(false)
  if (inbox) {
    return <Conversations serverUrl={serverUrl} project="demo-native" screen={screen} storage={storage} onBack={() => setInbox(false)} />
  }
  return (
    <NononoJose
      serverUrl={serverUrl}
      project="demo-native"
      screen={screen}
      storage={storage}
      captureRef={captureRef}
      getDocumentAsync={getDocumentAsync}
      launchImageLibraryAsync={launchImageLibraryAsync}
      onOpenConversations={() => setInbox(true)}
    >
      <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingTop: 48 }} style={{ flex: 1, backgroundColor: '#f4f4f5' }}>
        <Text style={{ fontSize: 28, fontWeight: '700' }}>{screen === '/tasks' ? 'Mes tâches' : 'Terminées'}</Text>
        {TASKS.map((task) => (
          <View key={task} style={{ backgroundColor: 'white', borderRadius: 12, padding: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '600' }}>{task}</Text>
            <Text style={{ color: '#64748b' }}>Aujourd’hui · Équipe produit</Text>
          </View>
        ))}
        <Pressable onPress={() => setScreen(screen === '/tasks' ? '/done' : '/tasks')} style={{ backgroundColor: '#0f172a', padding: 14, borderRadius: 10 }}>
          <Text style={{ color: 'white', textAlign: 'center' }}>{screen === '/tasks' ? 'Voir les tâches terminées' : 'Voir mes tâches'}</Text>
        </Pressable>
      </ScrollView>
    </NononoJose>
  )
}
