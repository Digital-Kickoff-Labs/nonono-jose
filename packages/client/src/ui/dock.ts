/** Distance of the dock from the viewport's right and bottom edges. */
export type DockInset = { right: number; bottom: number }
export type Size = { width: number; height: number }

export const DOCK_MARGIN = 16
export const DEFAULT_DOCK: DockInset = { right: DOCK_MARGIN, bottom: DOCK_MARGIN }

/** Keeps the whole dock on screen, at least `DOCK_MARGIN` from every edge. */
export function clampDock(inset: DockInset, viewport: Size, dock: Size): DockInset {
  const maxRight = Math.max(DOCK_MARGIN, viewport.width - dock.width - DOCK_MARGIN)
  const maxBottom = Math.max(DOCK_MARGIN, viewport.height - dock.height - DOCK_MARGIN)
  return {
    right: Math.round(Math.min(Math.max(DOCK_MARGIN, inset.right), maxRight)),
    bottom: Math.round(Math.min(Math.max(DOCK_MARGIN, inset.bottom), maxBottom)),
  }
}

export function sameInset(a: DockInset, b: DockInset) {
  return a.right === b.right && a.bottom === b.bottom
}

/** A stored inset, or `null` when absent or unreadable. */
export function parseDockInset(raw: unknown): DockInset | null {
  if (typeof raw !== 'string') return null
  try {
    const { right, bottom } = JSON.parse(raw) as Partial<DockInset>
    return Number.isFinite(right) && Number.isFinite(bottom) ? { right: right!, bottom: bottom! } : null
  } catch {
    return null
  }
}

/** Panels open away from the nearest corner: aligned on the dock's left or right edge, above or below it. */
export function panelPlacement(inset: DockInset, viewport: Size) {
  return {
    align: inset.right > viewport.width / 2 ? ('left' as const) : ('right' as const),
    below: inset.bottom > viewport.height * 0.45,
  }
}
