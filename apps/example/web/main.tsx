import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Conversations, NononoJose } from '@digital-kickoff-labs/nonono-jose-react'

const SERVER_URL = `${location.protocol}//${location.hostname}:4000`

function usePath() {
  const [path, setPath] = useState(location.pathname)
  useEffect(() => {
    const sync = () => setPath(location.pathname)
    addEventListener('popstate', sync)
    return () => removeEventListener('popstate', sync)
  }, [])
  return [path, (next: string) => (history.pushState(null, '', next), setPath(next))] as const
}

const pages = {
  '/': {
    kicker: 'Démo',
    title: 'Un espace simple pour toute votre équipe',
    cards: [
      ['Projets', 'Les tâches, les fichiers et les échanges, au même endroit.'],
      ['Calendrier', 'Les échéances et les réunions de chacun, en un coup d’œil.'],
      ['Rapports', 'Les indicateurs clés, à jour sans export manuel.'],
    ],
  },
  '/pricing': {
    kicker: 'Trois formules',
    title: 'Des tarifs simples',
    cards: [
      ['Starter · 9 €', 'Une équipe et l’essentiel pour démarrer.'],
      ['Pro · 29 €', 'Plusieurs équipes, les rôles admin et l’historique.'],
      ['Entreprise · 99 €', 'Toute l’organisation, les exports et un accompagnement.'],
    ],
  },
} as const

function Demo() {
  const [path, navigate] = usePath()
  const openConversations = () => navigate('/conversations')
  if (path === '/conversations') {
    return (
      <>
        <Conversations serverUrl={SERVER_URL} project="demo" onBack={() => navigate('/')} />
        <NononoJose serverUrl={SERVER_URL} project="demo" path={path} onOpenConversations={openConversations} />
      </>
    )
  }
  const page = path === '/pricing' ? pages['/pricing'] : pages['/']
  return (
    <main className="nj:relative nj:mx-auto nj:min-h-screen nj:max-w-5xl nj:overflow-hidden nj:px-6 nj:py-16 nj:font-sans nj:text-zinc-800 nj:antialiased">
      <div className="nj:pointer-events-none nj:absolute nj:-top-24 nj:-left-16 nj:h-72 nj:w-72 nj:rounded-full nj:bg-violet-300/60 nj:blur-3xl" />
      <div className="nj:pointer-events-none nj:absolute nj:top-8 nj:-right-16 nj:h-64 nj:w-64 nj:rounded-full nj:bg-sky-300/60 nj:blur-3xl" />
      <nav className="nj:relative nj:mb-14 nj:flex nj:items-center nj:gap-2">
        {(['/', '/pricing'] as const).map((target) => (
          <a
            key={target}
            href={target}
            onClick={(event) => (event.preventDefault(), navigate(target))}
            className={`nj:rounded-full nj:px-4 nj:py-2 nj:text-sm nj:font-semibold nj:transition nj:duration-200 ${
              path === target ? 'nj:bg-zinc-950 nj:text-white nj:shadow-lg nj:shadow-zinc-900/20' : 'nj:text-zinc-500 nj:hover:bg-white nj:hover:text-zinc-950'
            }`}
          >
            {target === '/' ? 'Accueil' : 'Tarifs'}
          </a>
        ))}
      </nav>
      <p className="nj:relative nj:mb-3 nj:text-xs nj:font-semibold nj:tracking-[0.32em] nj:text-violet-600 nj:uppercase">{page.kicker}</p>
      <h1 id="hero-title" className="nj:relative nj:max-w-3xl nj:font-display nj:text-5xl nj:leading-[1.05] nj:font-medium nj:tracking-tight nj:text-balance nj:text-zinc-950">
        {page.title}
      </h1>
      <p className="nj:relative nj:mt-4 nj:max-w-xl nj:text-lg nj:leading-relaxed nj:text-zinc-500">
        Une page de démonstration pour poser des commentaires, voir les curseurs et annoter pour l’IA.
      </p>
      <section className="nj:relative nj:mt-12 nj:grid nj:gap-4 nj:sm:grid-cols-3">
        {page.cards.map(([title, copy]) => (
          <article
            key={title}
            className="nj:rounded-3xl nj:border nj:border-white/80 nj:bg-white/75 nj:p-6 nj:shadow-xl nj:shadow-zinc-300/50 nj:backdrop-blur-xl nj:transition nj:duration-300 nj:hover:-translate-y-1"
          >
            <h2 className="nj:font-display nj:text-2xl nj:font-medium nj:text-zinc-950">{title}</h2>
            <p className="nj:mt-2 nj:text-sm nj:leading-relaxed nj:text-zinc-500">{copy}</p>
            <button
              type="button"
              className="nj:mt-6 nj:rounded-full nj:bg-zinc-950 nj:px-4 nj:py-2 nj:text-sm nj:font-semibold nj:text-white nj:shadow-md nj:transition nj:duration-200 nj:hover:bg-violet-700"
            >
              Découvrir
            </button>
          </article>
        ))}
      </section>
      <NononoJose serverUrl={SERVER_URL} project="demo" path={path} onOpenConversations={openConversations} />
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<Demo />)
