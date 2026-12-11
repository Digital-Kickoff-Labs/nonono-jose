/** Set on everything the widget renders: page pickers, captures and the cursor CSS skip it. */
export const WIDGET_ATTRIBUTE = 'data-nonono-jose'
export const WIDGET_SELECTOR = `[${WIDGET_ATTRIBUTE}]`

export const STORAGE_KEYS = {
  token: 'nonono-jose:token',
  aiNotes: 'nonono-jose:ai-notes',
  dock: 'nonono-jose:dock',
  tool: 'nonono-jose:tool',
} as const

export const ACCENT = { comment: '#2563eb', ai: '#7c3aed' } as const
export const RESOLVED_COLOR = '#9ca3af'

/** Length of the exit animation, before the widget folds into its bubble. */
export const EXIT_DURATION = 400

/** The arrow of every drawn cursor, in an 18×18 box. */
export const CURSOR_PATH = 'M1 1 L1 15 L5 11 L8 17 L10.5 16 L7.5 10 L13 10 Z'
