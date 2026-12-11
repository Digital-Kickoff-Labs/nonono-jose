import { useKnobStretch, type Tool } from '@digital-kickoff-labs/nonono-jose-client'
import { MessageSquare, Sparkles, type LucideIcon } from 'lucide-react'

type Tone = 'blue' | 'violet'

type ModeToggleProps = {
  mode: Tool
  commentCount: number
  aiCount: number
  aiPanelOpen: boolean
  threadsPanelOpen: boolean
  onSelect: (tool: Tool) => void
  onAiBadge: () => void
  onCommentBadge: () => void
}

const TRACK: Record<Tool, string> = { ai: 'nj:bg-violet-600', comment: 'nj:bg-blue-600' }
const THUMB: Record<Tool, string> = { ai: 'nj:translate-x-full nj:opacity-100', comment: 'nj:translate-x-0 nj:opacity-100' }

/** Admin switch between commenting and annotating for the AI, iOS style. Each side shows its count. */
export function ModeToggle({ mode, commentCount, aiCount, aiPanelOpen, threadsPanelOpen, onSelect, onAiBadge, onCommentBadge }: ModeToggleProps) {
  const stretching = useKnobStretch(mode)
  return (
    <div
      role="group"
      aria-label="Mode de revue"
      className={`nj:relative nj:flex nj:rounded-full nj:p-0.5 nj:shadow-[inset_0_1px_3px_rgba(0,0,0,0.28)] nj:transition-colors nj:duration-300 nj:ease-nj-ios ${TRACK[mode]}`}
    >
      <div
        aria-hidden
        className={`nj:pointer-events-none nj:absolute nj:top-0.5 nj:bottom-0.5 nj:left-0.5 nj:w-[calc(50%-2px)] nj:rounded-full nj:bg-white nj:shadow-[0_3px_8px_rgba(0,0,0,0.28),0_1px_1px_rgba(0,0,0,0.16)] nj:transition-all nj:duration-300 nj:ease-nj-ios ${THUMB[mode]} ${stretching ? 'nj:animate-nj-ios-knob' : ''}`}
      />
      <ModeSegment
        active={mode === 'comment'}
        tone="blue"
        icon={MessageSquare}
        title="Commenter"
        count={commentCount}
        countLabel={`${commentCount} commentaires, ${threadsPanelOpen ? 'fermer' : 'afficher'} les fils de la page`}
        badgeTitle={threadsPanelOpen ? 'Fermer les fils de la page' : 'Fils de la page'}
        badgePressed={threadsPanelOpen}
        onClick={() => onSelect('comment')}
        onBadgeClick={onCommentBadge}
      />
      <ModeSegment
        active={mode === 'ai'}
        tone="violet"
        icon={Sparkles}
        title="Annoter pour l’IA"
        count={aiCount}
        countLabel={`${aiCount} annotations IA`}
        badgeTitle={aiPanelOpen ? 'Fermer les annotations IA' : 'Annotations IA'}
        badgePressed={aiPanelOpen}
        onClick={() => onSelect('ai')}
        onBadgeClick={onAiBadge}
      />
    </div>
  )
}

type ModeSegmentProps = {
  active: boolean
  tone: Tone
  icon: LucideIcon
  title: string
  count: number
  countLabel: string
  onClick: () => void
  onBadgeClick?: () => void
  badgeTitle?: string
  badgePressed?: boolean
}

function ModeSegment({ active, tone, icon: Icon, title, count, countLabel, onClick, onBadgeClick, badgeTitle, badgePressed }: ModeSegmentProps) {
  const iconTone = active ? 'nj:text-zinc-950' : 'nj:text-white'
  return (
    <div className="nj:relative nj:z-10">
      <button
        type="button"
        aria-pressed={active}
        title={title}
        onClick={onClick}
        className={`nj:grid nj:h-9 nj:w-11 nj:place-items-center nj:rounded-full nj:transition-colors nj:duration-300 ${iconTone}`}
      >
        <Icon size={18} strokeWidth={2.25} aria-hidden />
      </button>
      <CountBadge count={count} label={countLabel} tone={tone} pressed={active || badgePressed} title={badgeTitle} onClick={onBadgeClick} />
    </div>
  )
}

type CountBadgeProps = { count: number; label: string; tone: Tone; pressed?: boolean; title?: string; onClick?: () => void }

/** A button when `onClick` is given, a plain label otherwise. */
function CountBadge({ count, label, tone, pressed, title, onClick }: CountBadgeProps) {
  const className = `nj:absolute nj:-top-1 nj:-right-1 nj:z-10 nj:grid nj:h-[18px] nj:min-w-[18px] nj:animate-nj-pop nj:place-items-center nj:rounded-full nj:border-2 nj:border-zinc-950 nj:px-1 nj:text-[10px] nj:leading-none nj:font-bold nj:tabular-nums ${
    pressed ? 'nj:bg-white nj:text-zinc-950' : tone === 'violet' ? 'nj:bg-fuchsia-500 nj:text-white' : 'nj:bg-blue-500 nj:text-white'
  }`
  if (!onClick) {
    return (
      <span aria-label={label} className={className}>
        {count}
      </span>
    )
  }
  return (
    <button type="button" aria-label={label} aria-pressed={pressed} title={title} onClick={onClick} className={className}>
      {count}
    </button>
  )
}
