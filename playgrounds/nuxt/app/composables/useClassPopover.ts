import { inject, onScopeDispose, provide, toValue, watch } from 'vue'
import type { ComputedRef, InjectionKey, MaybeRefOrGetter } from 'vue'
import { previewClassName, scopeCovers } from '../utils/class-preview'
import type { EditScope, ScopeChip } from '../utils/class-preview'
import { findPick, pickPreview } from '../utils/pick-part'
import type { PickElement, PickInstance } from '../utils/pick-part'
import { themeParts } from '../utils/theme-inspect'
import type { InspectableTheme, MergeClasses } from '../utils/theme-inspect'

const AREA_SELECTOR = '[data-copy-element-area]'

/** One class shown on the page in place of a row's class, for the instances the scope covers */
export interface ClassPreviewRequest {
  part: string
  from: string
  to: string
  scope: EditScope
}

export interface ClassPreview {
  /** Compiles the classes once and adds their CSS to the page (option swatches, previews) */
  prepare: (classes: string[]) => Promise<void>
  /** Swaps the class on the page, over the pinned ones; replaces the previous `show` */
  show: (request: ClassPreviewRequest) => Promise<void>
  /** Puts back what `show` swapped; the pinned swaps stay */
  clear: () => void
  /** Keeps these swaps on the page, in order, until the next `pin` (the applied but unsaved edits); `[]` removes them */
  pin: (requests: ClassPreviewRequest[]) => Promise<void>
}

export interface ClassPreviewOptions {
  /** The evaluated theme of the Design target */
  theme: MaybeRefOrGetter<InspectableTheme | undefined>
  /** Component name of the Design target, e.g. `Button` */
  name: MaybeRefOrGetter<string | undefined>
  merge: MaybeRefOrGetter<MergeClasses>
}

interface Instance extends PickInstance {
  subTree?: { el?: unknown, children?: unknown }
}

async function compileCss(candidates: string[]) {
  const response = await fetch('/api/paper-css', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ candidates })
  })
  if (!response.ok) {
    throw new Error(`paper-css ${response.status}`)
  }
  const data = await response.json() as { css?: string }
  return data.css ?? ''
}

function rootElement(instance: Instance) {
  const el = instance.subTree?.el
  if (el instanceof Element) {
    return el
  }
  const children = instance.subTree?.children
  return Array.isArray(children) ? children.map(child => (child as { el?: unknown })?.el).find(child => child instanceof Element) : undefined
}

function isPageMutation(record: MutationRecord) {
  const target = record.target as Element
  if (target.closest?.(AREA_SELECTOR)) {
    return true
  }
  return Array.from(record.addedNodes).some(node => node instanceof Element && (node.matches(AREA_SELECTOR) || !!node.querySelector(AREA_SELECTOR)))
}

/**
 * Live preview of classes on the page: each class is compiled through `POST /api/paper-css`, its CSS added once,
 * and the elements of the part (`[data-slot=<part>]`) of every target instance whose combination the scope covers
 * get the new class. Two layers: the pinned swaps (applied edits), then the one `show` swap (the highlighted option).
 * They are put back on again when Vue re-renders an element or mounts a new instance. Nothing is written; `clear`,
 * `pin([])` and disposing the scope restore the page.
 */
export function createClassPreview(options: ClassPreviewOptions): ClassPreview {
  const compiled = new Map<string, Promise<void>>()
  let style: HTMLStyleElement | undefined
  // The page's own class of each swapped element, and the class the preview put there
  const swapped = new Map<Element, { original: string | null, applied: string }>()
  let pinned: ClassPreviewRequest[] = []
  let shown: ClassPreviewRequest | undefined
  let showRequest = 0
  let pinRequest = 0
  let observer: MutationObserver | undefined

  function append(css: string) {
    style ??= Object.assign(document.createElement('style'), { id: 'design-tab-preview' })
    if (!style.isConnected) {
      document.head.append(style)
    }
    style.append(document.createTextNode(`${css}\n`))
  }

  // One request per batch of new classes; a failed batch can be asked again
  function prepare(classes: string[]) {
    const unique = [...new Set(classes)]
    const missing = unique.filter(cls => !compiled.has(cls))
    if (missing.length) {
      const batch = compileCss(missing).then(append).catch(() => {
        missing.forEach(cls => compiled.delete(cls))
      })
      missing.forEach(cls => compiled.set(cls, batch))
    }
    return Promise.all(unique.map(cls => compiled.get(cls))).then(() => {})
  }

  function covered({ part, scope }: ClassPreviewRequest) {
    const theme = toValue(options.theme)
    const name = toValue(options.name)
    if (!theme || !name) {
      return []
    }
    const parts = themeParts(theme)
    const elements: Element[] = []
    for (const area of document.querySelectorAll(AREA_SELECTOR)) {
      for (const element of area.querySelectorAll(`[data-slot="${CSS.escape(part)}"]`)) {
        const pick = findPick(element as unknown as PickElement, { name, parts, area: area as unknown as PickElement })
        if (pick?.element !== (element as unknown as PickElement)) {
          continue
        }
        const combo = pickPreview(theme, pick.owner, rootElement(pick.owner as Instance) as unknown as PickElement | undefined)
        if (scopeCovers(scope, combo)) {
          elements.push(element)
        }
      }
    }
    return elements
  }

  // Vue sets the class it wants when it re-renders an element: put the preview back over it
  function observe(on: boolean) {
    if (!on) {
      observer?.disconnect()
      observer = undefined
      return
    }
    if (!observer && typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver((records) => {
        if (records.some(isPageMutation)) {
          render()
        }
      })
      observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] })
    }
  }

  // The class of the element without the preview: Vue's own class when it re-rendered the element since the swap
  function baseOf(element: Element) {
    const entry = swapped.get(element)
    const current = element.getAttribute('class')
    return entry && current === entry.applied ? entry.original : current
  }

  function write(element: Element, value: string | null) {
    if (element.getAttribute('class') === value) {
      return
    }
    if (value === null) {
      element.removeAttribute('class')
    } else {
      element.setAttribute('class', value)
    }
  }

  // Computes the class of every covered element from the page's own class, then writes only what differs, so a render
  // that changes nothing touches nothing (the observer never feeds itself)
  function render() {
    const layers = shown ? [...pinned, shown] : pinned
    const merge = toValue(options.merge)
    const next = new Map<Element, { original: string | null, applied: string }>()
    for (const layer of layers) {
      for (const element of covered(layer)) {
        const original = next.get(element)?.original ?? baseOf(element)
        const from = next.get(element)?.applied ?? original ?? ''
        next.set(element, { original, applied: previewClassName(from, layer.from, layer.to, merge) })
      }
    }
    for (const element of swapped.keys()) {
      if (!next.has(element)) {
        write(element, baseOf(element))
      }
    }
    for (const [element, { applied }] of next) {
      write(element, applied)
    }
    swapped.clear()
    next.forEach((entry, element) => swapped.set(element, entry))
    observe(layers.length > 0)
    observer?.takeRecords()
  }

  const changes = (request: ClassPreviewRequest) => !!request.to && request.to !== request.from

  async function show(preview: ClassPreviewRequest) {
    const current = ++showRequest
    if (!changes(preview)) {
      shown = undefined
      render()
      return
    }
    await prepare([preview.to])
    if (current !== showRequest) {
      return
    }
    shown = preview
    render()
  }

  function clear() {
    showRequest++
    shown = undefined
    render()
  }

  async function pin(requests: ClassPreviewRequest[]) {
    const current = ++pinRequest
    const next = requests.filter(changes)
    if (next.length) {
      await prepare(next.map(request => request.to))
      if (current !== pinRequest) {
        return
      }
    }
    pinned = next
    render()
  }

  // The covered instances depend on the theme: a swap pinned before it loaded (Design tab opened again) shows once it does
  watch(() => [toValue(options.theme), toValue(options.name)], () => {
    if (pinned.length || shown) {
      render()
    }
  })

  onScopeDispose(() => {
    showRequest++
    pinRequest++
    shown = undefined
    pinned = []
    render()
    style?.remove()
  })

  return { prepare, show, clear, pin }
}

/** What the class popover needs from the Design tab */
export interface ClassPopoverContext {
  /** "Applies to" chips for the preview's size, variant and color */
  chips: ComputedRef<ScopeChip[]>
  /** The app's theme colors, for the Fill and Text lists */
  colors: ComputedRef<string[]>
  preview: ClassPreview
}

const classPopoverKey: InjectionKey<ClassPopoverContext> = Symbol('class-popover')

export function provideClassPopover(context: ClassPopoverContext) {
  provide(classPopoverKey, context)
  return context
}

/** The Design tab's popover context; `undefined` outside it */
export function useClassPopover() {
  return inject(classPopoverKey, undefined)
}
