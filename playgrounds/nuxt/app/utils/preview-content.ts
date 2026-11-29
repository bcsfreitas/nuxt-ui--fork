import type { PreviewCombo, VariantKey } from './theme-inspect'

/** Something the Preview can add to or remove from the page's instances: one prop and the value it gets when on */
export interface ContentToggle {
  /** The component prop, e.g. `leadingIcon` */
  key: string
  label: string
  value: unknown
  /** The theme's boolean variant this content turns on (`leading` for a leading icon), so the class list follows */
  variant?: string
}

/** Every content the Preview knows, in the order its switches show. A component gets the ones it has a prop for. */
export const CONTENT_TOGGLES: ContentToggle[] = [
  { key: 'leadingIcon', label: 'Leading icon', value: 'i-lucide-rocket', variant: 'leading' },
  { key: 'trailingIcon', label: 'Trailing icon', value: 'i-lucide-arrow-right', variant: 'trailing' },
  { key: 'icon', label: 'Icon', value: 'i-lucide-rocket' },
  { key: 'avatar', label: 'Avatar', value: { src: 'https://github.com/benjamincanac.png' }, variant: 'leading' },
  { key: 'description', label: 'Description', value: 'A short description.' },
  { key: 'placeholder', label: 'Placeholder', value: 'Placeholder' },
  { key: 'kbds', label: 'Shortcut', value: ['meta', 'k'] },
  { key: 'chip', label: 'Chip', value: true },
  { key: 'actions', label: 'Actions', value: [{ label: 'Action' }] },
  { key: 'close', label: 'Close button', value: true },
  { key: 'required', label: 'Required', value: true },
  { key: 'loading', label: 'Loading', value: true },
  { key: 'disabled', label: 'Disabled', value: true }
]

/**
 * The content toggles a component gets: one per prop it has, except props the theme already has as a variant
 * (they keep their variant switch), and `icon` when the component also has `leadingIcon`.
 */
export function contentToggles(propNames: string[], keys: VariantKey[]): ContentToggle[] {
  const props = new Set(propNames)
  const variants = new Map(keys.map(key => [key.key, key]))
  return CONTENT_TOGGLES
    .filter(toggle => props.has(toggle.key) && !variants.has(toggle.key))
    .filter(toggle => toggle.key !== 'icon' || !props.has('leadingIcon'))
    .map(toggle => toggle.variant && variants.get(toggle.variant)?.boolean ? toggle : { ...toggle, variant: undefined })
}

/** Variant switches a content toggle replaces: `leading` alone shows nothing, `Leading icon` adds the icon */
export function replacedVariants(toggles: ContentToggle[]): string[] {
  return [...new Set(toggles.flatMap(toggle => toggle.variant ?? []))]
}

/** The Preview after a content change: each replaced variant is on while one of its toggles is on */
export function contentCombo(toggles: ContentToggle[], content: Record<string, unknown>, preview: PreviewCombo): PreviewCombo {
  const next = { ...preview }
  for (const variant of replacedVariants(toggles)) {
    next[variant] = toggles.some(toggle => toggle.variant === variant && toggle.key in content)
  }
  return next
}

/** The component key of `<UTheme :props>` and `useComponentProps`: `InputMenu` → `inputMenu` */
export function themePropsKey(name: string) {
  return name.charAt(0).toLowerCase() + name.slice(1)
}

/** The part of a vnode the instance walk reads */
export interface WalkVNode {
  component?: WalkInstance | null
  children?: unknown
  suspense?: { activeBranch?: WalkVNode | null } | null
}

/** The part of a component instance the instance walk reads */
export interface WalkInstance {
  type?: { __name?: string, name?: string }
  props?: Record<string, unknown>
  subTree?: WalkVNode | null
}

function isVNode(value: unknown): value is WalkVNode {
  return typeof value === 'object' && value !== null && ('component' in value || 'children' in value || 'suspense' in value)
}

/**
 * The instances of the component `name` rendered under `root` (an element's `__vnode`), outermost first.
 * Walks components, Suspense branches (NuxtPage) and children; an instance found is not walked into.
 */
export function findInstances(root: WalkVNode | undefined, name: string, limit = 50): WalkInstance[] {
  const found: WalkInstance[] = []
  const seen = new Set<unknown>()
  const stack: unknown[] = [root]
  while (stack.length && found.length < limit) {
    const node = stack.pop()
    if (Array.isArray(node)) {
      stack.push(...[...node].reverse())
      continue
    }
    if (!isVNode(node) || seen.has(node)) {
      continue
    }
    seen.add(node)
    const instance = node.component
    if (instance) {
      if ((instance.type?.__name || instance.type?.name) === name) {
        found.push(instance)
      } else {
        stack.push(instance.subTree)
      }
      continue
    }
    if (node.suspense?.activeBranch) {
      stack.push(node.suspense.activeBranch)
    }
    if (Array.isArray(node.children)) {
      stack.push(node.children)
    }
  }
  return found
}

/** Every prop the rendered instances of `name` declare */
export function instancePropNames(instances: WalkInstance[]): string[] {
  return [...new Set(instances.flatMap(instance => Object.keys(instance.props ?? {})))]
}
