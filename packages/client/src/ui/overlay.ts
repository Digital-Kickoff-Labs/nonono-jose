import { useEffect, useMemo, useReducer, useRef } from 'react'
import type { TokenStorage } from '@digital-kickoff-labs/nonono-jose-js'
import { EXIT_DURATION, STORAGE_KEYS } from '../constants'

/** What a click on the page creates: a comment thread, or an admin note for an AI. One is always selected. */
export type Tool = 'comment' | 'ai'
export type Panel = 'login' | 'ai' | 'threads'
/** `leaving` plays the exit animation, then the widget folds into a bubble. */
export type Shell = 'open' | 'leaving' | 'closed'

export type OverlayState<Draft> = {
  shell: Shell
  mode: Tool
  draft: Draft | null
  openThread: string | null
  openNote: string | null
  panel: Panel | null
}

export type OverlayAction<Draft> =
  | { type: 'select-tool'; tool: Tool }
  | { type: 'place'; draft: Draft }
  | { type: 'toggle-thread'; id: string }
  | { type: 'open-thread'; id: string }
  | { type: 'toggle-note'; id: string }
  | { type: 'toggle-panel'; panel: Panel }
  | { type: 'open-panel'; panel: Panel }
  | { type: 'close'; layer: 'draft' | 'note' | 'panel' }
  | { type: 'back' }
  | { type: 'dismiss' }
  | { type: 'folded' }
  | { type: 'reopen' }

export function initialOverlay<Draft>(): OverlayState<Draft> {
  return { shell: 'open', mode: 'comment', draft: null, openThread: null, openNote: null, panel: null }
}

const toggle = (current: string | null, id: string) => (current === id ? null : id)

export function overlayReducer<Draft>(state: OverlayState<Draft>, action: OverlayAction<Draft>): OverlayState<Draft> {
  switch (action.type) {
    case 'select-tool':
      // Switching tools drops the draft of the other one; the active tool stays on.
      return state.mode === action.tool ? state : { ...state, mode: action.tool, draft: null }
    case 'place':
      return { ...state, draft: action.draft, openThread: null, openNote: null }
    case 'toggle-thread':
      return { ...state, openNote: null, openThread: toggle(state.openThread, action.id) }
    case 'open-thread':
      return { ...state, openThread: action.id }
    case 'toggle-note':
      return { ...state, openThread: null, draft: null, openNote: toggle(state.openNote, action.id) }
    case 'toggle-panel':
      return { ...state, panel: state.panel === action.panel ? null : action.panel }
    case 'open-panel':
      return { ...state, panel: action.panel }
    case 'close':
      if (action.layer === 'draft') return { ...state, draft: null }
      if (action.layer === 'note') return { ...state, openNote: null }
      return { ...state, panel: null }
    case 'back':
      // Innermost layer first, like Escape or Android's back button.
      if (state.shell !== 'open') return state
      if (state.draft) return { ...state, draft: null }
      if (state.openNote) return { ...state, openNote: null }
      if (state.openThread) return { ...state, openThread: null }
      if (state.panel) return { ...state, panel: null }
      return overlayReducer(state, { type: 'dismiss' })
    case 'dismiss':
      return state.shell === 'open' ? { ...initialOverlay<Draft>(), mode: state.mode, shell: 'leaving' } : state
    case 'folded':
      return state.shell === 'leaving' ? { ...state, shell: 'closed' } : state
    case 'reopen':
      return state.shell === 'closed' ? { ...state, shell: 'open' } : state
  }
}

export const isTool = (value: unknown): value is Tool => value === 'comment' || value === 'ai'

export const toolFor = (mode: Tool, isAdmin: boolean): Tool => (isAdmin ? mode : 'comment')

type OverlayOptions = { signedIn: boolean; storage?: TokenStorage | null; isAdmin?: boolean }

/**
 * Which layers of the widget are open. Shared by the web and native overlays. Only the signed-in can place.
 * The chosen tool is kept in `storage`; only admins get the AI tool.
 */
export function useOverlay<Draft>({ signedIn, storage, isAdmin = false }: OverlayOptions) {
  const [state, dispatch] = useReducer(overlayReducer<Draft>, undefined, initialOverlay<Draft>)
  const chosenBeforeRestore = useRef(false)

  useEffect(() => {
    let cancelled = false
    Promise.resolve(storage?.getItem(STORAGE_KEYS.tool)).then((saved) => {
      if (!cancelled && !chosenBeforeRestore.current && isTool(saved)) dispatch({ type: 'select-tool', tool: saved })
    })
    return () => {
      cancelled = true
    }
  }, [storage])

  useEffect(() => {
    if (state.shell !== 'leaving') return
    const timer = setTimeout(() => dispatch({ type: 'folded' }), EXIT_DURATION)
    return () => clearTimeout(timer)
  }, [state.shell])

  const actions = useMemo(
    () => ({
      selectTool: (tool: Tool) => {
        chosenBeforeRestore.current = true
        dispatch({ type: 'select-tool', tool })
        void storage?.setItem(STORAGE_KEYS.tool, tool)
      },
      place: (draft: Draft) => dispatch({ type: 'place', draft }),
      toggleThread: (id: string) => dispatch({ type: 'toggle-thread', id }),
      showThread: (id: string) => dispatch({ type: 'open-thread', id }),
      toggleNote: (id: string) => dispatch({ type: 'toggle-note', id }),
      togglePanel: (panel: Panel) => dispatch({ type: 'toggle-panel', panel }),
      showPanel: (panel: Panel) => dispatch({ type: 'open-panel', panel }),
      closeDraft: () => dispatch({ type: 'close', layer: 'draft' }),
      closeNote: () => dispatch({ type: 'close', layer: 'note' }),
      closePanel: () => dispatch({ type: 'close', layer: 'panel' }),
      back: () => dispatch({ type: 'back' }),
      dismiss: () => dispatch({ type: 'dismiss' }),
      reopen: () => dispatch({ type: 'reopen' }),
    }),
    [storage]
  )

  // Page clicks place while the widget is open, except over a draft being written.
  const placing = signedIn && state.shell === 'open' && !state.draft
  return { ...state, mode: toolFor(state.mode, isAdmin), placing, ...actions }
}

export type Overlay<Draft> = ReturnType<typeof useOverlay<Draft>>
