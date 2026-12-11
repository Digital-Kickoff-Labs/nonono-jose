import { describe, expect, test } from 'bun:test'
import { shoot } from './capture'

function recorder() {
  const hidden: boolean[] = []
  return { hidden, setHidden: (value: boolean) => void hidden.push(value), nextFrames: async () => {} }
}

describe('shoot', () => {
  test('captureScreen ne répond jamais : rejet après le délai, widget masqué puis réaffiché', async () => {
    const tools = recorder()
    await expect(shoot(true, { ...tools, captureScreen: () => new Promise<string>(() => {}), timeout: 10 })).rejects.toThrow('pas de réponse')
    expect(tools.hidden).toEqual([true, false])
  })

  test('captureScreen rejette : widget réaffiché', async () => {
    const tools = recorder()
    await expect(shoot(true, { ...tools, captureScreen: () => Promise.reject(new Error('natif')) })).rejects.toThrow('natif')
    expect(tools.hidden).toEqual([true, false])
  })

  test('le widget est masqué avant la capture plein écran', async () => {
    const tools = recorder()
    const uri = await shoot(true, { ...tools, captureScreen: async () => (tools.hidden.at(-1) ? 'screen.jpg' : 'visible.jpg') })
    expect(uri).toBe('screen.jpg')
  })

  test('sans écran du widget par-dessus : captureRef, sans aucun masquage', async () => {
    const tools = recorder()
    const uri = await shoot(false, { ...tools, captureScreen: async () => 'screen.jpg', captureApp: async () => 'app.jpg' })
    expect(uri).toBe('app.jpg')
    expect(tools.hidden).toEqual([])
  })

  test('sans rien pour capturer : null', async () => {
    expect(await shoot(false, recorder())).toBeNull()
  })
})
