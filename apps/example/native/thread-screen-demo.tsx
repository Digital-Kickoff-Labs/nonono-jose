import type { TokenStorage } from '@digital-kickoff-labs/nonono-jose-js'
import { Text, View } from 'react-native'
import { useReview } from '../../../packages/client/src'
import { Layer } from '../../../packages/react-native/src/components/layer.native'
import { InlineLayersProvider } from '../../../packages/react-native/src/components/layer-fill'
import { ThreadScreen } from '../../../packages/react-native/src/components/thread-screen'

type ThreadScreenDemoProps = { serverUrl: string; storage: TokenStorage; inline: boolean }

/** `/native#thread-screen`: the iOS and Android conversation screen, rendered in the browser on the latest thread. */
export function ThreadScreenDemo({ serverUrl, storage, inline }: ThreadScreenDemoProps) {
  const review = useReview({ serverUrl, project: 'demo-native', path: '/tasks', storage })
  const thread = review.threads.filter((candidate) => candidate.path === '/tasks').sort((a, b) => b.createdAt - a.createdAt)[0]
  const back = () => (location.hash = '')
  if (!thread) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text>{review.ready ? 'Aucun fil sur /tasks : connectez-vous et commentez depuis /native.' : 'Chargement…'}</Text>
      </View>
    )
  }
  return (
    <InlineLayersProvider value={inline}>
      <Layer bare accent="#000" title="Commentaire" subtitle={thread.path} onClose={back}>
        <ThreadScreen thread={thread} review={review} onClose={back} />
      </Layer>
    </InlineLayersProvider>
  )
}
