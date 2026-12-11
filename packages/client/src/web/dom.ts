import { WIDGET_SELECTOR } from '../constants'

export function isInsideWidget(target: EventTarget | null) {
  return target instanceof Element && !!target.closest(WIDGET_SELECTOR)
}

/** Escape pressed in one of the host page's own fields belongs to the host. */
export function isHostField(target: EventTarget | null) {
  return target instanceof Element && !isInsideWidget(target) && !!target.closest('input, textarea, select, [contenteditable="true"]')
}

/** Topmost page element at a viewport point, under the widget if it covers it. */
export function pageElementAt(x: number, y: number): Element | null {
  if (typeof document === 'undefined') return null
  return document.elementsFromPoint(x, y).find((node) => !isInsideWidget(node)) ?? null
}

/** A drag ends with a click on whatever is under the pointer: swallow it. */
export function swallowNextClick() {
  const stop = (click: MouseEvent) => {
    click.preventDefault()
    click.stopPropagation()
    window.removeEventListener('click', stop, true)
  }
  window.addEventListener('click', stop, true)
}
