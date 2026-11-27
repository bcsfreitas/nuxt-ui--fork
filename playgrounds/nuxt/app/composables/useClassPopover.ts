import { inject, onScopeDispose, provide, toValue } from 'vue'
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
  /** Swaps the class on the page; replaces the previous preview */
  show: (request: ClassPreviewRequest) => Promise<void>
  /** Puts the page's classes back */
  clear: () => void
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

/**
 * Live preview of a class on the page: the class is compiled through `POST /api/paper-css`, its CSS added once,
 * and the elements of the part (`[data-slot=<part>]`) of every target instance whose combination the scope covers
 * get the new class. Nothing is written; `clear` restores the page.
 */
export function createClassPreview(options: ClassPreviewOptions): ClassPreview {
  const compiled = new Map<string, Promise<void>>()
  let style: HTMLStyleElement | undefined
  let swapped: Array<{ element: Element, original: string | null, applied: string }> = []
  let request = 0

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

  function restore() {
    for (const { element, original, applied } of swapped) {
      // A re-render since the swap already set the class Vue wants
      if (element.getAttribute('class') !== applied) {
        continue
      }
      if (original === null) {
        element.removeAttribute('class')
      } else {
        element.setAttribute('class', original)
      }
    }
    swapped = []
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

  async function show(preview: ClassPreviewRequest) {
    const current = ++request
    restore()
    if (!preview.to || preview.to === preview.from) {
      return
    }
    await prepare([preview.to])
    if (current !== request) {
      return
    }
    const merge = toValue(options.merge)
    for (const element of covered(preview)) {
      const original = element.getAttribute('class')
      const applied = previewClassName(original ?? '', preview.from, preview.to, merge)
      element.setAttribute('class', applied)
      swapped.push({ element, original, applied })
    }
  }

  function clear() {
    request++
    restore()
  }

  onScopeDispose(() => {
    clear()
    style?.remove()
  })

  return { prepare, show, clear }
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
