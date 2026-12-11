import { useEffect, useRef } from 'react'
import { ACCENT, CURSOR_PATH, isInsideWidget, type Tool } from '@digital-kickoff-labs/nonono-jose-client'
import { userColor, type User } from '@digital-kickoff-labs/nonono-jose-js'
import { Sparkles } from 'lucide-react'
import { Portrait } from './avatar'

/** Outline of the element under the pointer while placing, in page coordinates. */
export function HoverOutline({ box, tool }: { box: DOMRect; tool: Tool }) {
  return (
    <div
      className={`nj:pointer-events-none nj:absolute nj:rounded-xl nj:ring-2 nj:transition-all nj:duration-150 ${
        tool === 'ai' ? 'nj:bg-violet-500/15 nj:ring-violet-500' : 'nj:bg-blue-500/15 nj:ring-blue-500'
      }`}
      style={{ left: box.left + window.scrollX, top: box.top + window.scrollY, width: box.width, height: box.height }}
    />
  )
}

/**
 * The drawn arrow that replaces the system pointer while placing. Moved through the DOM, not state:
 * a render per mouse move would be wasted.
 */
export function PlaceCursor({ tool }: { tool: Tool }) {
  const node = useRef<HTMLDivElement>(null)
  useEffect(() => {
    document.documentElement.dataset.njCursor = tool
    const move = (event: MouseEvent) => {
      const element = node.current
      if (!element) return
      element.style.opacity = isInsideWidget(event.target) ? '0' : '1'
      element.style.transform = `translate(${event.clientX}px, ${event.clientY}px)`
    }
    window.addEventListener('mousemove', move)
    return () => {
      delete document.documentElement.dataset.njCursor
      window.removeEventListener('mousemove', move)
    }
  }, [tool])

  return (
    <div ref={node} aria-hidden className="nj:pointer-events-none nj:fixed nj:top-0 nj:left-0 nj:z-[2147483002] nj:opacity-0">
      {tool === 'ai' && (
        <span className="nj:absolute nj:-top-6 nj:left-7 nj:grid nj:place-items-center">
          <Sparkles size={28} strokeWidth={5} className="nj:absolute nj:text-white" />
          <Sparkles size={28} strokeWidth={2.25} className="nj:relative nj:text-fuchsia-500" />
        </span>
      )}
      <svg width="52" height="52" viewBox="0 0 18 18" className="nj:block nj:drop-shadow-md" style={{ transform: 'translate(-3px, -3px)' }}>
        <path d={CURSOR_PATH} fill={ACCENT[tool]} stroke="white" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    </div>
  )
}

/** Someone else's pointer, with their name. */
export function PeerCursor({ user, left, top }: { user: User; left: number; top: number }) {
  const color = userColor(user.id)
  return (
    <div className="nj:pointer-events-none nj:absolute" style={{ left, top, transition: 'left 80ms linear, top 80ms linear' }}>
      <svg width="18" height="18" viewBox="0 0 18 18" className="nj:block nj:drop-shadow-md">
        <path d={CURSOR_PATH} fill={color} stroke="white" strokeWidth="1.2" />
      </svg>
      <span
        className="nj:absolute nj:top-3.5 nj:left-3.5 nj:inline-flex nj:items-center nj:gap-1 nj:rounded-full nj:py-0.5 nj:pr-2 nj:pl-0.5 nj:text-[11px] nj:font-medium nj:whitespace-nowrap nj:text-white nj:shadow-md"
        style={{ background: color }}
      >
        <span className="nj:h-4 nj:w-4 nj:shrink-0 nj:overflow-hidden nj:rounded-full">
          <Portrait src={user.avatar} name={user.name} color={color} />
        </span>
        {user.name}
      </span>
    </div>
  )
}
