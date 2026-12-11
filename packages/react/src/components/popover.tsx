import type { ReactNode } from 'react'
import { surface } from '../theme'

const WIDTH = 320
const OFFSET = 24

/** A card next to a page point, on its right unless it would overflow the viewport. */
export function Popover({ left, top, accent, children }: { left: number; top: number; accent: string; children: ReactNode }) {
  const fitsRight = left + OFFSET + WIDTH < window.scrollX + window.innerWidth
  return (
    <div
      className={`${surface} nj:absolute nj:z-30 nj:animate-nj-rise nj:overflow-hidden`}
      style={{ left: fitsRight ? left + OFFSET : left - WIDTH - OFFSET, top: top - 8, width: WIDTH }}
    >
      <div className="nj:h-1" style={{ background: accent }} />
      <div className="nj:p-4">{children}</div>
    </div>
  )
}
