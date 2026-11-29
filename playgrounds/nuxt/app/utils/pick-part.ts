import { previewCombo, themeParts } from './theme-inspect'
import type { InspectableTheme, PreviewCombo } from './theme-inspect'

/** The part of a Vue component instance the picker reads (`element.__vueParentComponent`) */
export interface PickInstance {
  type?: { __name?: string, name?: string, __file?: string }
  props?: Record<string, unknown>
  parent?: PickInstance | null
  /** The rendered vnode tree: `el` is the root element, or a fragment's anchor with the elements in `children` */
  subTree?: { el?: unknown, children?: unknown }
}

/** The part of a DOM element the picker reads */
export interface PickElement {
  parentElement: PickElement | null
  __vueParentComponent?: PickInstance
  getAttribute: (name: string) => string | null
  querySelectorAll: (selectors: string) => ArrayLike<PickElement> | Iterable<PickElement>
}

export interface PickOptions {
  /** Component name of the Design target, e.g. `Button` */
  name: string
  /** Theme parts (slot names), e.g. `leadingIcon` */
  parts: string[]
  /** The page area: elements outside it (the panel, the sidebar) are never picked */
  area: PickElement
}

export interface PickedPart<Element extends PickElement = PickElement> {
  element: Element
  part: string
  owner: PickInstance
}

export function isLibraryComponent(instance: PickInstance) {
  return /[\\/]runtime[\\/]components[\\/]/.test(instance.type?.__file ?? '')
}

export function instanceName(instance: PickInstance) {
  return instance.type?.__name || instance.type?.name
}

// Elements, not the text and comment nodes a fragment starts with
function isElement(value: unknown): value is PickElement {
  return typeof (value as PickElement | undefined)?.getAttribute === 'function'
}

/** The root element an instance renders: its subtree's element, or the first element of a fragment */
export function instanceRoot<Element extends PickElement = PickElement>(instance: PickInstance): Element | undefined {
  const el = instance.subTree?.el
  if (isElement(el)) {
    return el as Element
  }
  const children = instance.subTree?.children
  return Array.isArray(children) ? children.map(child => (child as { el?: unknown } | null)?.el).find(isElement) as Element | undefined : undefined
}

// The closest library instance named `name` that renders `element`; none when the playground Navbar is on the way
function ownerOf(element: PickElement, name: string) {
  let owner: PickInstance | undefined
  for (let instance = element.__vueParentComponent; instance; instance = instance.parent ?? undefined) {
    const isLibrary = isLibraryComponent(instance)
    if (!isLibrary && instanceName(instance) === 'Navbar') {
      return undefined
    }
    if (!owner && isLibrary && instanceName(instance) === name) {
      owner = instance
    }
  }
  return owner
}

/**
 * The part under `hovered`: the closest `[data-slot]` element that names a theme part and belongs to the
 * closest instance of the target component. `data-slot` values are the theme's slot names (`leadingIcon`).
 */
export function findPick<Element extends PickElement>(hovered: Element, { name, parts, area }: PickOptions): PickedPart<Element> | undefined {
  const owner = ownerOf(hovered, name)
  if (!owner) {
    return undefined
  }

  let found: PickedPart<Element> | undefined
  for (let element: PickElement | null = hovered; element; element = element.parentElement) {
    if (element === area) {
      return found
    }
    const slot = element.getAttribute('data-slot')
    if (!found && slot && parts.includes(slot) && ownerOf(element, name) === owner) {
      found = { element: element as Element, part: slot, owner }
    }
  }
  return undefined
}

/**
 * The preview of a picked instance: its props the theme knows, defaults for the rest. Boolean keys that name a
 * group of parts (`leading` → `leadingIcon`, `leadingAvatar`) are on when one of those parts is rendered,
 * since components compute them (Button's `isLeading`) rather than take them as props.
 */
export function pickPreview(theme: InspectableTheme, owner: PickInstance, root: PickElement | undefined): PreviewCombo {
  const props: Record<string, unknown> = { ...owner.props }
  const parts = themeParts(theme)
  const rendered = new Set<string>()
  for (const element of Array.from(root?.querySelectorAll('[data-slot]') ?? [])) {
    const slot = element.getAttribute('data-slot')
    if (slot && ownerOf(element, instanceName(owner) ?? '') === owner) {
      rendered.add(slot)
    }
  }

  for (const [key, values] of Object.entries(theme.variants ?? {})) {
    const group = parts.filter(part => part.startsWith(key) && /^[A-Z]/.test(part.slice(key.length)))
    if (group.length && Object.keys(values ?? {}).includes('true')) {
      props[key] = group.some(part => rendered.has(part))
    }
  }
  return previewCombo(theme, props)
}
