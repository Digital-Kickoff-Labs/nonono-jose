import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { clampDock, DEFAULT_DOCK, panelPlacement, parseDockInset, sameInset, STORAGE_KEYS, swallowNextClick, type DockInset } from '@digital-kickoff-labs/nonono-jose-client'
import type { TokenStorage } from '@digital-kickoff-labs/nonono-jose-js'
import { viewport } from '../dom'

/** Pointer travel under which a press stays a click. */
const DRAG_THRESHOLD = 5

type DockProps = { storage: TokenStorage; overlay?: ReactNode; children: ReactNode }

/** Floating corner that holds the toolbar. Dragged anywhere on screen; the position is saved. */
export function Dock({ storage, overlay, children }: DockProps) {
  const node = useRef<HTMLDivElement>(null)
  const [stored] = useState(() => storage.getItem(STORAGE_KEYS.dock))
  const [inset, setInset] = useState<DockInset>(() => parseDockInset(stored) ?? DEFAULT_DOCK)
  const [dragging, setDragging] = useState(false)
  const insetRef = useRef(inset)
  insetRef.current = inset

  function fit(next: DockInset) {
    const box = node.current?.getBoundingClientRect()
    return box ? clampDock(next, viewport(), box) : next
  }

  function refit() {
    setInset((current) => {
      const next = fit(current)
      return sameInset(next, current) ? current : next
    })
  }

  useEffect(() => {
    if (!(stored instanceof Promise)) return
    let cancelled = false
    stored.then((raw) => {
      const saved = parseDockInset(raw)
      if (!cancelled && saved) setInset(fit(saved))
    })
    return () => {
      cancelled = true
    }
  }, [stored])

  useLayoutEffect(refit, [])

  useEffect(() => {
    window.addEventListener('resize', refit)
    return () => window.removeEventListener('resize', refit)
  }, [])

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return
    const box = node.current?.getBoundingClientRect()
    if (!box) return
    const start = { pointer: event.pointerId, x: event.clientX, y: event.clientY, right: window.innerWidth - box.right, bottom: window.innerHeight - box.bottom }
    let moved = false

    const move = (pointer: PointerEvent) => {
      if (pointer.pointerId !== start.pointer) return
      const dx = pointer.clientX - start.x
      const dy = pointer.clientY - start.y
      if (!moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return
      moved = true
      setDragging(true)
      setInset(fit({ right: start.right - dx, bottom: start.bottom - dy }))
    }

    const up = (pointer: PointerEvent) => {
      if (pointer.pointerId !== start.pointer) return
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      if (!moved) return
      setDragging(false)
      const current = node.current?.getBoundingClientRect()
      const next = current
        ? clampDock({ right: window.innerWidth - current.right, bottom: window.innerHeight - current.bottom }, viewport(), current)
        : insetRef.current
      setInset(next)
      void storage.setItem(STORAGE_KEYS.dock, JSON.stringify(next))
      swallowNextClick()
    }

    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  const placement = panelPlacement(inset, viewport())
  return (
    <div ref={node} data-nj-dock="" className="nj:fixed nj:z-[2147483001]" style={{ right: inset.right, bottom: inset.bottom }}>
      {overlay && (
        <div data-dock-overlay="" className="nj:absolute nj:z-10" style={{ [placement.align]: 0, [placement.below ? 'top' : 'bottom']: 'calc(100% + 8px)' }}>
          {overlay}
        </div>
      )}
      <div
        data-nj-dock-handle=""
        data-dragging={dragging ? '' : undefined}
        className={`nj:touch-none nj:select-none ${dragging ? 'nj:cursor-grabbing' : 'nj:cursor-grab'}`}
        onPointerDown={onPointerDown}
      >
        {children}
      </div>
    </div>
  )
}
