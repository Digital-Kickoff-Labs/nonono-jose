import type { ReactNode } from 'react'

type SmallButtonProps = {
  primary?: boolean
  disabled?: boolean
  type?: 'button' | 'submit'
  onClick?: () => void
  children: ReactNode
}

export function SmallButton({ primary, disabled, type = 'button', onClick, children }: SmallButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`nj:inline-flex nj:items-center nj:gap-1.5 nj:rounded-full nj:px-3 nj:py-1.5 nj:text-xs nj:font-semibold nj:transition nj:duration-200 nj:disabled:opacity-40 ${
        primary ? 'nj:bg-zinc-950 nj:text-white nj:shadow-md nj:hover:bg-zinc-800' : 'nj:border nj:border-zinc-200 nj:bg-white nj:text-zinc-800 nj:hover:bg-zinc-50'
      }`}
    >
      {children}
    </button>
  )
}

type ToolbarButtonProps = { title?: string; onClick: () => void; children: ReactNode }

export function ToolbarButton({ title, onClick, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="nj:inline-flex nj:items-center nj:gap-2 nj:rounded-full nj:px-3.5 nj:py-2 nj:text-[13px] nj:font-semibold nj:text-white nj:transition nj:duration-200 nj:hover:bg-white/10"
    >
      {children}
    </button>
  )
}

/** Icon only: the label is the tooltip and what a screen reader says. */
export function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className="nj:grid nj:h-7 nj:w-7 nj:place-items-center nj:rounded-full nj:border nj:border-zinc-200 nj:bg-white nj:text-zinc-700 nj:transition nj:duration-200 nj:hover:bg-zinc-50 nj:hover:text-zinc-950"
    >
      {children}
    </button>
  )
}
