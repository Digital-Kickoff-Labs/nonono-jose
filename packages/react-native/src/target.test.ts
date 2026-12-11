import { describe, expect, test } from 'bun:test'
import { hostTargetNode, targetAt, targetLabel, type Box, type TargetNode } from './target'

type Fake = { box: Box | null; names?: string[]; props?: Record<string, unknown>; text?: string; children?: Fake[] }

function node({ box, names = [], props = {}, text = '', children = [] }: Fake): TargetNode {
  return { tag: 'View', children: () => children.map(node), rect: () => box, props: () => props, names: () => names, text: () => text }
}

const screen = { x: 0, y: 0, width: 400, height: 800 }

describe('targetAt', () => {
  test('le plus profond sous le doigt, avec les noms de composants et les identifiants', () => {
    const tree = node({
      box: screen,
      names: ['ArretImprevu'],
      children: [
        { box: { x: 0, y: 0, width: 400, height: 100 }, names: ['Header'], text: 'Titre' },
        {
          box: { x: 0, y: 100, width: 400, height: 200 },
          names: ['ClientPicker'],
          props: { testID: 'client-picker' },
          children: [{ box: { x: 10, y: 110, width: 200, height: 40 }, names: ['Text'], text: '  Sélectionner\n un client ' }],
        },
      ],
    })
    expect(targetAt(tree, 50, 120)).toEqual({
      selector: 'ArretImprevu › ClientPicker [testID=client-picker]',
      tag: 'View',
      text: 'Sélectionner un client',
      classes: '',
      box: { x: 10, y: 110, width: 200, height: 40 },
    })
  })

  test('à profondeur égale, le dernier enfant est au-dessus', () => {
    const tree = node({
      box: screen,
      children: [
        { box: screen, names: ['Below'] },
        { box: screen, names: ['Above'] },
      ],
    })
    expect(targetAt(tree, 10, 10)?.selector).toBe('Above')
  })

  test('l’écran du dessus l’emporte sur un écran plus profond resté monté dessous', () => {
    const tree = node({
      box: screen,
      children: [
        { box: screen, names: ['List'], children: [{ box: { x: 0, y: 0, width: 100, height: 100 }, names: ['Row'] }] },
        { box: screen, names: ['Backdrop'] },
      ],
    })
    expect(targetAt(tree, 10, 10)?.selector).toBe('Backdrop')
  })

  test('pointerEvents : none est traversé, box-none laisse passer vers ses enfants', () => {
    const tree = node({
      box: screen,
      children: [
        { box: screen, names: ['Below'] },
        { box: screen, names: ['Glow'], props: { pointerEvents: 'none' } },
        { box: screen, names: ['Overlay'], props: { pointerEvents: 'box-none' }, children: [{ box: { x: 0, y: 0, width: 50, height: 50 }, names: ['Button'] }] },
      ],
    })
    expect(targetAt(tree, 10, 10)?.selector).toBe('Overlay › Button')
    expect(targetAt(tree, 100, 100)?.selector).toBe('Below')
  })

  test('un onglet inactif resté monté après l’onglet actif est ignoré', () => {
    const tree = node({
      box: screen,
      children: [
        { box: screen, names: ['Journee'], props: { activityState: 2 } },
        { box: screen, names: ['Semaine'], props: { activityState: 0 } },
      ],
    })
    expect(targetAt(tree, 10, 10)?.selector).toBe('Journee')
  })

  test('une icône sans texte dans une carte ne prend pas le texte de toute la carte', () => {
    const tree = node({
      box: screen,
      names: ['Card'],
      text: 'Bonjour Thomas 3 interventions Planning Tournée',
      children: [{ box: screen, names: ['Header'], children: [{ box: screen, names: ['IconWrap'], children: [{ box: screen, names: ['Icon'] }] }] }],
    })
    expect(targetAt(tree, 10, 10)?.text).toBe('')
  })

  test('les noms minifiés et les composants de React Native sont ignorés', () => {
    const tree = node({ box: screen, names: ['a', 'Xy', 'View', 'Planning'], children: [{ box: screen, names: ['b'], props: { accessibilityLabel: 'Valider' } }] })
    expect(targetAt(tree, 10, 10)?.selector).toBe('Planning › [accessibilityLabel=Valider]')
  })

  test('le texte est tronqué à 120 caractères', () => {
    const tree = node({ box: screen, text: 'x'.repeat(300) })
    expect(targetAt(tree, 10, 10)?.text).toHaveLength(120)
  })

  test('sans rien sous le doigt, ou sans arbre : undefined', () => {
    expect(targetAt(node({ box: screen }), 500, 10)).toBeUndefined()
    expect(targetAt(null, 0, 0)).toBeUndefined()
  })

  test('un nœud qui lève une exception est ignoré, jamais propagé', () => {
    const broken: TargetNode = {
      ...node({ box: screen }),
      children: () => [
        {
          ...node({ box: screen }),
          rect: () => {
            throw new Error('gone')
          },
        },
      ],
    }
    expect(targetAt(broken, 10, 10)?.box).toEqual(screen)
  })
})

describe('targetLabel', () => {
  test('borné sous la limite du serveur, même avec un sélecteur de 2000 caractères', () => {
    const label = targetLabel({ selector: 'x'.repeat(2000), tag: 'View', text: 'Valider', classes: '', box: screen })
    expect(label.length).toBeLessThanOrEqual(500)
  })

  test('le texte suit le sélecteur', () => {
    expect(targetLabel({ selector: 'Planning', tag: 'View', text: 'Valider', classes: '', box: screen })).toBe('Planning « Valider »')
  })
})

describe('hostTargetNode', () => {
  test('sans les API DOM de la nouvelle architecture : null', () => {
    expect(hostTargetNode(null)).toBeNull()
    expect(hostTargetNode({ measure() {} })).toBeNull()
  })

  test('lit les noms et les props depuis l’instance interne, jusqu’à la vue hôte au-dessus', () => {
    function ClientPicker() {}
    const parentHost = { stateNode: { canonical: {} }, type: 'RCTView' }
    const screenFiber = { type: { displayName: 'ArretImprevu' }, return: parentHost }
    const pickerFiber = { type: ClientPicker, return: screenFiber }
    const memoFiber = { type: { type: { render: function Card() {} } }, return: pickerFiber }
    const host = {
      tagName: 'RN:View',
      children: [],
      textContent: 'Client',
      getBoundingClientRect: () => ({ x: 0, y: 0, width: 10, height: 10, top: 0 }),
      __internalInstanceHandle: { stateNode: { canonical: { currentProps: { testID: 'picker' } } }, return: memoFiber },
    }
    const adapted = hostTargetNode(host)!
    expect(adapted.names()).toEqual(['ArretImprevu', 'ClientPicker', 'Card'])
    expect(adapted.props()).toEqual({ testID: 'picker' })
    expect(adapted.rect()).toEqual({ x: 0, y: 0, width: 10, height: 10 })
    expect(targetAt(adapted, 5, 5)?.selector).toBe('ArretImprevu › ClientPicker › Card [testID=picker]')
  })
})
