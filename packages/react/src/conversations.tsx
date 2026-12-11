'use client'

import { useState } from 'react'
import { useReview, WIDGET_ATTRIBUTE, type Review } from '@digital-kickoff-labs/nonono-jose-client'
import {
  countOpen,
  excerpt,
  formatTime,
  groupThreadsByPath,
  initials,
  pluralize,
  replyLabel,
  threadPreview,
  userColor,
  type Thread,
  type TokenStorage,
  type UploadFile,
  type User,
} from '@digital-kickoff-labs/nonono-jose-js'
import { Inbox } from 'lucide-react'
import { Composer } from './components/composer'
import { LoginPanel } from './components/login-panel'
import { MessageMedia } from './components/message-media'
import { localStorageAdapter, threadHref as pageLink } from './dom'

export type ConversationsProps = {
  serverUrl: string
  /** Without a project, every project of the server, grouped by project. */
  project?: string
  storage?: TokenStorage
  /** Host navigation, for example back to the reviewed page. */
  onBack?: () => void
  /**
   * Where a thread was left, opened there; `null` hides the link. Defaults, with a `project`, to its page on this site,
   * for web threads only. Without one, no link: the threads belong to other sites.
   */
  threadHref?: (thread: Thread) => string | null
}

/** Admin page listing every thread of the project, or of every project, page by page. */
export function Conversations({ serverUrl, project, storage, onBack, threadHref = project ? pageLink : noLink }: ConversationsProps) {
  const review = useReview({
    serverUrl,
    // ponytail: without a project, no live updates (the socket joins the shared '' room, where nothing is broadcast); reload to refresh.
    project: project ?? '',
    path: typeof window === 'undefined' ? '/' : window.location.pathname,
    storage: storage ?? localStorageAdapter,
    scope: project ? 'project' : 'all',
  })
  const isAdmin = review.user?.role === 'admin'

  return (
    <div {...{ [WIDGET_ATTRIBUTE]: '' }} className="nj:relative nj:min-h-screen nj:overflow-hidden nj:bg-zinc-950 nj:font-sans nj:text-white nj:antialiased">
      <div className="nj:pointer-events-none nj:absolute nj:-top-24 nj:left-1/4 nj:h-72 nj:w-72 nj:rounded-full nj:bg-blue-500/25 nj:blur-3xl" />
      <div className="nj:pointer-events-none nj:absolute nj:top-0 nj:right-0 nj:h-80 nj:w-80 nj:rounded-full nj:bg-fuchsia-500/20 nj:blur-3xl" />
      <div className="nj:relative nj:mx-auto nj:grid nj:max-w-3xl nj:gap-8 nj:px-6 nj:py-12">
        {onBack && (
          <button type="button" onClick={onBack} className="nj:w-fit nj:text-sm nj:font-semibold nj:text-white/70 nj:transition nj:duration-200 nj:hover:text-white">
            ← Retour
          </button>
        )}
        <header className="nj:grid nj:gap-3">
          <p className="nj:m-0 nj:text-xs nj:font-semibold nj:tracking-[0.32em] nj:text-blue-300 nj:uppercase">Revue</p>
          <h1 className="nj:m-0 nj:inline-flex nj:items-center nj:gap-3 nj:font-display nj:text-5xl nj:leading-none nj:font-medium nj:tracking-tight">
            <Inbox className="nj:text-fuchsia-300" size={32} strokeWidth={1.75} />
            Tous les fils
          </h1>
          {isAdmin && (
            <p className="nj:m-0 nj:max-w-xl nj:text-base nj:leading-relaxed nj:text-white/70">
              {project ? 'Tous les fils du projet, page par page.' : 'Tous les fils de tous les projets, projet par projet.'}
            </p>
          )}
        </header>
        {!review.ready ? (
          <p className="nj:m-0 nj:text-white/60">Chargement…</p>
        ) : !review.user ? (
          <LoginPanel review={review} onDone={() => {}} />
        ) : isAdmin ? (
          project ? (
            <ThreadList threads={review.threads} review={review} threadHref={threadHref} />
          ) : (
            <ProjectList threads={review.threads} review={review} threadHref={threadHref} />
          )
        ) : (
          <p className="nj:m-0 nj:text-white/80">Réservé aux admins.</p>
        )}
      </div>
    </div>
  )
}

function ProjectList({ threads, review, threadHref }: { threads: Thread[]; review: Review; threadHref: ThreadHref }) {
  if (!threads.length) return <p className="nj:m-0 nj:text-white/70">Aucun fil pour l’instant.</p>
  const projects = [...new Set(threads.map((thread) => thread.project))].sort((a, b) => a.localeCompare(b, 'fr'))
  return (
    <div className="nj:grid nj:gap-14">
      {projects.map((project) => (
        <section key={project} className="nj:grid nj:gap-4">
          <h2 className="nj:m-0 nj:font-display nj:text-4xl nj:font-medium nj:tracking-tight nj:text-fuchsia-200">{project}</h2>
          <ThreadList threads={threads.filter((thread) => thread.project === project)} review={review} threadHref={threadHref} PathHeading="h3" />
        </section>
      ))}
    </div>
  )
}

function ThreadList({
  threads,
  review,
  threadHref,
  PathHeading = 'h2',
}: {
  threads: Thread[]
  review: Review
  threadHref: ThreadHref
  PathHeading?: 'h2' | 'h3'
}) {
  const [openId, setOpenId] = useState<string | null>(null)
  if (!threads.length) return <p className="nj:m-0 nj:text-white/70">Aucun fil pour l’instant.</p>

  const open = countOpen(threads)
  return (
    <div className="nj:grid nj:gap-10">
      <div className="nj:flex nj:flex-wrap nj:gap-2">
        <Count tone="blue">{pluralize(open, 'ouvert', 'ouverts')}</Count>
        <Count tone="fuchsia">{pluralize(threads.length - open, 'résolu', 'résolus')}</Count>
      </div>
      {groupThreadsByPath(threads).map((group) => {
        const groupOpen = countOpen(group.threads)
        return (
          <section key={group.path} className="nj:grid nj:gap-3">
            <header className="nj:flex nj:flex-wrap nj:items-end nj:justify-between nj:gap-3">
              <PathHeading className="nj:m-0 nj:font-display nj:text-2xl nj:font-medium nj:tracking-tight">{group.path}</PathHeading>
              <p className="nj:m-0 nj:text-xs nj:font-semibold">
                <span className="nj:text-blue-300">{pluralize(groupOpen, 'ouvert', 'ouverts')}</span>
                <span className="nj:text-white/40"> · </span>
                <span className="nj:text-fuchsia-300">{pluralize(group.threads.length - groupOpen, 'résolu', 'résolus')}</span>
              </p>
            </header>
            <div className="nj:grid nj:gap-3">
              {group.threads.map((thread) => (
                <ThreadRow
                  key={thread.id}
                  thread={thread}
                  review={review}
                  href={threadHref(thread)}
                  open={openId === thread.id}
                  onToggle={() => setOpenId(openId === thread.id ? null : thread.id)}
                />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}

type ThreadHref = (thread: Thread) => string | null

const noLink: ThreadHref = () => null

type ThreadRowProps = { thread: Thread; review: Review; href: string | null; open: boolean; onToggle: () => void }

function ThreadRow({ thread, review, href, open, onToggle }: ThreadRowProps) {
  // No capture: the commented page is not the one on screen.
  const reply = async (body: string, files: UploadFile[]) => void (await review.reply(thread.id, body, { files }))
  return (
    <article
      className={`nj:overflow-hidden nj:rounded-3xl nj:bg-gradient-to-r nj:p-px nj:shadow-2xl nj:shadow-zinc-950/40 ${
        thread.resolved ? 'nj:from-white/15 nj:to-white/10' : 'nj:from-blue-400/70 nj:via-fuchsia-400/70 nj:to-violet-400/70'
      }`}
    >
      <div className="nj:rounded-3xl nj:bg-zinc-950/80 nj:p-4 nj:backdrop-blur-xl">
        <div className="nj:flex nj:items-start nj:justify-between nj:gap-3">
          <Author user={thread.author} />
          <span
            className={`nj:shrink-0 nj:rounded-full nj:px-2.5 nj:py-1 nj:text-[11px] nj:font-semibold ${
              thread.resolved ? 'nj:bg-white/10 nj:text-white/70' : 'nj:bg-blue-500 nj:text-white'
            }`}
          >
            {thread.resolved ? 'Résolu' : 'Ouvert'}
          </span>
        </div>
        <p className="nj:mt-3 nj:mb-0 nj:text-sm nj:leading-relaxed nj:text-white/90">{excerpt(threadPreview(thread))}</p>
        <div className="nj:mt-3 nj:flex nj:items-center nj:justify-between nj:gap-3">
          <span className="nj:text-xs nj:font-medium nj:text-fuchsia-200">{replyLabel(thread.messages.length - 1)}</span>
          <span className="nj:flex nj:gap-2">
            {href && (
              <a
                href={href}
                className="nj:rounded-full nj:bg-blue-500 nj:px-3 nj:py-1.5 nj:text-xs nj:font-semibold nj:text-white nj:no-underline nj:transition nj:duration-200 nj:hover:bg-blue-400"
              >
                Voir sur la page
              </a>
            )}
            <button
              type="button"
              onClick={onToggle}
              className="nj:rounded-full nj:bg-white/10 nj:px-3 nj:py-1.5 nj:text-xs nj:font-semibold nj:text-white nj:transition nj:duration-200 nj:hover:bg-white/20"
            >
              {open ? 'Fermer' : 'Lire le fil'}
            </button>
          </span>
        </div>
        {open && (
          <div className="nj:mt-4 nj:grid nj:gap-3 nj:border-t nj:border-white/10 nj:pt-4">
            {thread.messages.map((message) => (
              <div key={message.id} className="nj:grid nj:gap-1">
                <div className="nj:text-[11px] nj:font-medium nj:text-white/50">
                  {message.author.name} · {formatTime(message.createdAt)}
                </div>
                {message.body && <p className="nj:m-0 nj:text-sm nj:leading-relaxed nj:break-words nj:whitespace-pre-wrap">{message.body}</p>}
                <MessageMedia message={message} serverUrl={review.serverUrl} tone="dark" />
              </div>
            ))}
            <div className="nj:rounded-2xl nj:bg-white nj:p-3 nj:text-[13px] nj:text-zinc-900">
              <Composer placeholder="Répondre…" submitLabel="Répondre" onSubmit={reply} />
            </div>
          </div>
        )}
      </div>
    </article>
  )
}

function Author({ user }: { user: User }) {
  return (
    <span className="nj:inline-flex nj:min-w-0 nj:items-center nj:gap-2">
      <span
        className="nj:grid nj:h-7 nj:w-7 nj:shrink-0 nj:place-items-center nj:overflow-hidden nj:rounded-full nj:text-[11px] nj:font-bold nj:text-white"
        style={{ background: userColor(user.id) }}
      >
        {user.avatar ? <img src={user.avatar} alt="" className="nj:h-full nj:w-full nj:object-cover" /> : initials(user.name)}
      </span>
      <span className="nj:truncate nj:font-semibold">{user.name}</span>
    </span>
  )
}

function Count({ tone, children }: { tone: 'blue' | 'fuchsia'; children: string }) {
  return (
    <span className={`nj:rounded-full nj:px-3 nj:py-1 nj:text-xs nj:font-semibold nj:text-white ${tone === 'blue' ? 'nj:bg-blue-500' : 'nj:bg-fuchsia-500'}`}>
      {children}
    </span>
  )
}
