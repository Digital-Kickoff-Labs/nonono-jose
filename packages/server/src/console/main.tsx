import { createRoot } from 'react-dom/client'
import { Conversations } from '@digital-kickoff-labs/nonono-jose-react'

createRoot(document.getElementById('root')!).render(<Conversations serverUrl={location.origin} />)
