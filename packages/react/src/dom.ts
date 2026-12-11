import type { AiNote, Anchor, TokenStorage } from '@digital-kickoff-labs/nonono-jose-js'
import { isInsideWidget } from '@digital-kickoff-labs/nonono-jose-client'

/** React's `useId` output (`:r1:`, `«r1»`, `_r_1_`): it changes between mounts, so it cannot find the element again. */
const GENERATED_ID = /:r[0-9a-z]+:|«r[0-9a-z]+»|_r_[0-9a-z]+_/

const idPrefixSelector = (prefix: string) => `[id^="${prefix.replace(/["\\]/g, '\\$&')}"]`

/**
 * `#id` for a stable id. For a generated one (Headless UI, Radix…), its fixed prefix when that alone picks the element,
 * e.g. the one open popover panel; `null` otherwise, and the selector climbs on.
 */
function idSelector(id: string): string | null {
  const generated = GENERATED_ID.exec(id)
  if (!generated) return `#${CSS.escape(id)}`
  if (!generated.index) return null
  const selector = idPrefixSelector(id.slice(0, generated.index))
  return document.querySelectorAll(selector).length === 1 ? selector : null
}

/** A selector that finds the element again on the next visit: nearest stable id or test id, then tag positions. */
export function selectorFor(element: Element): string {
  const parts: string[] = []
  let node: Element | null = element
  while (node && node !== document.body && node !== document.documentElement) {
    const id = node.id ? idSelector(node.id) : null
    if (id) return [id, ...parts].join(' > ')
    const testId = node.getAttribute('data-testid')
    if (testId) return [`[data-testid="${CSS.escape(testId)}"]`, ...parts].join(' > ')
    const tag = node.tagName
    const parent: Element | null = node.parentElement
    // The widget is portalled into the body: it must not shift the positions of the page's own elements.
    const twins = parent ? [...parent.children].filter((child) => child.tagName === tag && !isInsideWidget(child)) : []
    parts.unshift(twins.length > 1 ? `${tag.toLowerCase()}:nth-of-type(${twins.indexOf(node) + 1})` : tag.toLowerCase())
    node = parent
  }
  return ['body', ...parts].join(' > ')
}

/** The page element a click lands on, or `null` inside the widget. */
export function pickTarget(event: MouseEvent): Element | null {
  const target = event.target instanceof Element ? event.target : null
  if (!target || isInsideWidget(target)) return null
  return target === document.documentElement ? document.body : target
}

export function anchorFor(element: Element, event: MouseEvent): Anchor {
  const box = element.getBoundingClientRect()
  return {
    selector: selectorFor(element),
    x: box.width ? (event.clientX - box.left) / box.width : 0,
    y: box.height ? (event.clientY - box.top) / box.height : 0,
  }
}

/** The element of an anchor, `body` without a selector, `null` when it is gone or the selector is invalid. */
export function anchorElement(anchor: Anchor): Element | null {
  if (!anchor.selector) return document.body
  try {
    return document.querySelector(anchor.selector) ?? byIdPrefix(anchor.selector)
  } catch {
    return null
  }
}

/**
 * Selectors saved before generated ids were set aside start from one, e.g. `#headlessui-popover-panel-_r_7l_`:
 * retried on the id's fixed prefix, kept only when a single element matches.
 */
function byIdPrefix(selector: string): Element | null {
  const loose = selector.replace(/#((?:\\.|[\w-]|[^\x00-\x7f])+)/g, (whole, escaped: string) => {
    const id = escaped.replace(/\\(.)/g, '$1')
    const generated = GENERATED_ID.exec(id)
    return generated?.index ? idPrefixSelector(id.slice(0, generated.index)) : whole
  })
  if (loose === selector) return null
  const matches = document.querySelectorAll(loose)
  return matches.length === 1 ? matches[0]! : null
}

/** Page coordinates of an anchor, or `null` when its element is not on this page. */
export function resolveAnchor(anchor: Anchor) {
  const element = anchorElement(anchor)
  if (!element) return null
  const box = element.getBoundingClientRect()
  return { left: box.left + window.scrollX + anchor.x * box.width, top: box.top + window.scrollY + anchor.y * box.height }
}

/** Centres the anchor in the viewport; `false` when its element is not on the page. */
export function scrollToAnchor(anchor: Anchor): boolean {
  const pin = resolveAnchor(anchor)
  if (pin) window.scrollTo({ top: pin.top - window.innerHeight / 2, left: pin.left - window.innerWidth / 2, behavior: 'smooth' })
  return !!pin
}

/** Query parameter of a link to a thread: the widget opens it on arrival. */
export const THREAD_PARAM = 'nj-thread'

/** The page of a web thread, opening it there. `null` for a mobile one: its screen is not a page of the site. */
export function threadHref(thread: { id: string; path: string; anchor: Anchor }): string | null {
  // Web anchors always carry a selector (`body` at least); React Native ones never do.
  if (!thread.anchor.selector) return null
  return `${thread.path}?${THREAD_PARAM}=${encodeURIComponent(thread.id)}`
}

export function describeTarget(element: Element): NonNullable<AiNote['target']> {
  const box = element.getBoundingClientRect()
  return {
    selector: selectorFor(element),
    tag: element.tagName.toLowerCase(),
    text: (element.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 120),
    classes: typeof element.className === 'string' ? element.className.trim() : '',
    box: { x: box.left + window.scrollX, y: box.top + window.scrollY, width: box.width, height: box.height },
  }
}

export const localStorageAdapter: TokenStorage = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
  removeItem: (key) => window.localStorage.removeItem(key),
}

export function viewport() {
  return { width: window.innerWidth, height: window.innerHeight }
}
