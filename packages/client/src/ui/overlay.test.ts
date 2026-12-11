import { describe, expect, test } from 'bun:test'
import { initialOverlay, isTool, overlayReducer, toolFor, type OverlayAction, type OverlayState } from './overlay'

type Draft = { at: number }
const run = (...actions: OverlayAction<Draft>[]) => actions.reduce(overlayReducer<Draft>, initialOverlay<Draft>())

describe('overlayReducer', () => {
  test('poser un brouillon ferme les fils et garde l’outil', () => {
    const state = run({ type: 'toggle-thread', id: 't1' }, { type: 'place', draft: { at: 1 } })
    expect(state).toMatchObject({ mode: 'comment', draft: { at: 1 }, openThread: null, openNote: null })
  })

  test('un outil est toujours sélectionné, commentaire par défaut', () => {
    expect(initialOverlay().mode).toBe('comment')
    const kept = run({ type: 'place', draft: { at: 1 } }, { type: 'select-tool', tool: 'comment' })
    expect(kept).toMatchObject({ mode: 'comment', draft: { at: 1 } })
    const switched = run({ type: 'place', draft: { at: 1 } }, { type: 'select-tool', tool: 'ai' })
    expect(switched).toMatchObject({ mode: 'ai', draft: null })
  })

  test('retour ferme la couche la plus haute, puis replie le widget', () => {
    let state: OverlayState<Draft> = run({ type: 'toggle-panel', panel: 'ai' }, { type: 'toggle-thread', id: 't1' }, { type: 'place', draft: { at: 1 } })
    state = { ...state, openThread: 't1' }
    const layers = []
    for (let step = 0; step < 4; step++) {
      state = overlayReducer(state, { type: 'back' })
      layers.push([state.draft, state.openThread, state.panel, state.shell])
    }
    expect(layers).toEqual([
      [null, 't1', 'ai', 'open'],
      [null, null, 'ai', 'open'],
      [null, null, null, 'open'],
      [null, null, null, 'leaving'],
    ])
    expect(overlayReducer(state, { type: 'back' })).toBe(state)
  })

  test('fermer garde l’outil choisi, et la bulle rouvre', () => {
    const closed = run({ type: 'select-tool', tool: 'ai' }, { type: 'dismiss' }, { type: 'folded' })
    expect(closed).toMatchObject({ shell: 'closed', mode: 'ai' })
    expect(overlayReducer(closed, { type: 'reopen' }).shell).toBe('open')
  })

  test('ouvrir une note ferme le fil et le brouillon', () => {
    const state = run({ type: 'place', draft: { at: 1 } }, { type: 'toggle-thread', id: 't1' }, { type: 'toggle-note', id: 'n1' })
    expect(state).toMatchObject({ openNote: 'n1', openThread: null, draft: null })
  })

  test('seul un outil connu est relu depuis le stockage', () => {
    expect(isTool('ai')).toBe(true)
    expect(isTool('comment')).toBe(true)
    for (const raw of [null, undefined, '', 'AI', '{"x":1}']) expect(isTool(raw)).toBe(false)
  })

  test('un non-admin reste sur commentaire, même avec IA en stockage', () => {
    expect(toolFor('ai', false)).toBe('comment')
    expect(toolFor('ai', true)).toBe('ai')
    expect(toolFor('comment', true)).toBe('comment')
  })
})
