import { excerpt, type AiNote } from '@digital-kickoff-labs/nonono-jose-js'

export type Box = { x: number; y: number; width: number; height: number }
export type Target = NonNullable<AiNote['target']>

/** A host view of the app, whatever API exposes it. Every getter may throw: the walk then skips the node. */
export type TargetNode = {
  tag: string
  children(): TargetNode[]
  rect(): Box | null
  props(): { testID?: unknown; accessibilityLabel?: unknown; nativeID?: unknown; pointerEvents?: unknown; activityState?: unknown }
  /** Components rendering this view, outermost first, up to the view above it. */
  names(): string[]
  text(): string
}

const TEXT_LIMIT = 120
/** Higher up, an ancestor's text is the whole card or screen, not what was touched. */
const TEXT_ANCESTORS = 2
/** The server refuses an anchor label past 1000 characters. */
const LABEL_LIMIT = 500
const MAX_SEGMENTS = 6
const MAX_NODES = 5000
const IDENTIFIERS = ['testID', 'accessibilityLabel', 'nativeID'] as const
/** React Native's own wrappers: they say nothing about the app's code. */
const PLUMBING = new Set(['View', 'Text', 'TextImpl', 'ViewNativeComponent', 'TextAncestor', 'Pressable', 'ScrollView', 'Image', 'AnimatedComponent', 'Unknown'])

/** The view a touch at the point lands on, hit-tested like UIKit: topmost child first. `undefined` when nothing is found. */
export function targetAt(root: TargetNode | null | undefined, x: number, y: number): Target | undefined {
  if (!root) return undefined
  try {
    const path = hitPath(root, x, y, { visited: 0 }) ?? []
    const node = path.at(-1)
    const box = node && safe(() => node.rect())
    if (!node || !box) return undefined
    const text =
      path
        .slice(-1 - TEXT_ANCESTORS)
        .reverse()
        .map((item) => safe(() => item.text()) ?? '')
        .find((value) => value.trim()) ?? ''
    return {
      selector: selectorOf(path) || node.tag,
      tag: node.tag,
      text: text.replace(/\s+/g, ' ').trim().slice(0, TEXT_LIMIT),
      classes: '',
      box,
    }
  } catch {
    return undefined
  }
}

/** What a reader needs to find the touched view in the code: its components, then its text. Never refused by the server. */
export function targetLabel({ selector, text }: Target) {
  return excerpt(text ? `${selector} « ${excerpt(text, 40)} »` : selector, LABEL_LIMIT)
}

function hitPath(node: TargetNode, x: number, y: number, budget: { visited: number }): TargetNode[] | null {
  if (++budget.visited > MAX_NODES) return null
  const box = safe(() => node.rect())
  if (!box || !contains(box, x, y)) return null
  const props = safe(() => node.props())
  const pointerEvents = props?.pointerEvents
  // An inactive react-native-screens tab stays mounted, often after the active one, and gets no touch.
  if (pointerEvents === 'none' || props?.activityState === 0) return null
  const children = pointerEvents === 'box-only' ? [] : (safe(() => node.children()) ?? [])
  for (let index = children.length - 1; index >= 0; index--) {
    const path = hitPath(children[index]!, x, y, budget)
    if (path) return [node, ...path]
  }
  return pointerEvents === 'box-none' ? null : [node]
}

const contains = (box: Box, x: number, y: number) => box.width > 0 && box.height > 0 && x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height

/** `Screen › Picker [testID=picker]`: the app's component names, each view's identifiers on the last of them. */
function selectorOf(path: TargetNode[]) {
  const segments: string[] = []
  for (const node of path) {
    const names = (safe(() => node.names()) ?? []).filter(readable)
    const ids = IDENTIFIERS.flatMap((key) => {
      const value = safe(() => node.props()[key])
      return typeof value === 'string' && value ? [`[${key}=${value}]`] : []
    })
    for (const name of names) if (segments.at(-1) !== name) segments.push(name)
    if (ids.length) {
      const last = names.length ? segments.pop() : undefined
      segments.push([last, ...ids].filter(Boolean).join(' '))
    }
  }
  return segments.slice(-MAX_SEGMENTS).join(' › ')
}

/** Minified production names are one or two letters. */
const readable = (name: string) => name.length > 2 && !PLUMBING.has(name)

type Fiber = { type?: unknown; return?: Fiber | null; stateNode?: { canonical?: { currentProps?: Record<string, unknown> } } | null; memoizedProps?: Record<string, unknown> }
type HostElement = {
  tagName?: string
  children?: ArrayLike<HostElement>
  textContent?: string
  getBoundingClientRect?: () => Box
  __internalInstanceHandle?: Fiber
}

/** React Native 0.82+ with the new architecture: host refs implement the DOM node APIs. `null` anywhere else. */
export function hostTargetNode(element: unknown): TargetNode | null {
  const host = element as HostElement | null
  if (!host || typeof host.getBoundingClientRect !== 'function' || !host.children) return null
  const fiber = host.__internalInstanceHandle
  return {
    tag: host.tagName ?? 'View',
    children: () => Array.from(host.children ?? [], hostTargetNode).filter((node) => node !== null),
    rect: () => {
      const { x, y, width, height } = host.getBoundingClientRect!()
      return { x, y, width, height }
    },
    props: () => fiber?.stateNode?.canonical?.currentProps ?? fiber?.memoizedProps ?? {},
    names: () => componentNames(fiber),
    text: () => host.textContent ?? '',
  }
}

const isHost = (fiber: Fiber) => !!fiber.stateNode?.canonical

function componentNames(fiber: Fiber | undefined) {
  const names: string[] = []
  for (let node = fiber?.return, steps = 0; node && !isHost(node) && steps < 50; node = node.return, steps++) {
    const name = componentName(node.type)
    if (name) names.unshift(name)
  }
  return names
}

function componentName(type: unknown): string | undefined {
  if (typeof type === 'function') return (type as { displayName?: string }).displayName || type.name || undefined
  if (!type || typeof type !== 'object') return undefined
  const wrapper = type as { displayName?: string; render?: unknown; type?: unknown }
  return wrapper.displayName || componentName(wrapper.render) || componentName(wrapper.type)
}

function safe<T>(read: () => T): T | undefined {
  try {
    return read()
  } catch {
    return undefined
  }
}
