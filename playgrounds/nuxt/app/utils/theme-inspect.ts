import { extendTailwindMerge, twMerge } from 'tailwind-merge'

/** Variant value as a component passes it: the value key (`'md'`) or a boolean for `true` / `false` keys */
export type VariantValue = string | boolean

/** One value per variant key; a missing key falls back to `defaultVariants`, as in tailwind-variants */
export type PreviewCombo = Record<string, VariantValue | undefined>

/** `slot`, `variant:<key>=<value>` or `compound:<index in the evaluated compoundVariants>` */
export type RowSource = 'slot' | `variant:${string}=${string}` | `compound:${number}`

export interface ClassRow {
  label: ClassLabel
  class: string
  source: RowSource
  part: string
}

export interface VariantKey {
  key: string
  /** Value keys in theme order */
  values: string[]
  /** Only `true` / `false` keys: the component passes a boolean */
  boolean: boolean
  default?: VariantValue
}

export interface PartSummary {
  part: string
  label: string
  count: number
}

/** Labels in the order the class list shows them */
export const CLASS_LABELS = ['Fill', 'Text', 'Radius', 'Padding', 'Gap', 'Text size', 'Weight', 'Hover', 'Pressed', 'Disabled', 'Focus', 'Motion', 'Size', 'Inset', 'Shrink', 'Other'] as const

export type ClassLabel = typeof CLASS_LABELS[number]

/** The evaluated theme object, as exported by `#build/ui/<id>` */
export interface InspectableTheme {
  base?: unknown
  slots?: Record<string, unknown>
  variants?: Record<string, Record<string, unknown>>
  compoundVariants?: Array<Record<string, unknown>>
  defaultVariants?: Record<string, unknown>
}

export type MergeClasses = (classes: string) => string

type TwMergeConfig = Record<string, any>

function isEmpty(value: unknown) {
  return !value || typeof value !== 'object' || Object.keys(value).length === 0
}

// Same construction as tailwind-variants' `createTwMerge`: pass the app's `ui.tv.twMergeConfig` (from `getDefaultConfig` in `src/utils/defaults.ts`) so the merge matches the components'
export function createMerge(twMergeConfig: TwMergeConfig = {}): MergeClasses {
  if (isEmpty(twMergeConfig)) {
    return twMerge
  }
  return extendTailwindMerge({
    ...twMergeConfig,
    extend: {
      theme: twMergeConfig.theme,
      classGroups: twMergeConfig.classGroups,
      conflictingClassGroupModifiers: twMergeConfig.conflictingClassGroupModifiers,
      conflictingClassGroups: twMergeConfig.conflictingClassGroups,
      ...twMergeConfig.extend
    }
  })
}

const defaultMerge = createMerge()

// Flattens a class value the way tailwind-variants' `cx` does: arrays, strings, numbers, and class maps
function classList(value: unknown, out: string[] = []): string[] {
  if (!value && value !== 0) {
    return out
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      classList(item, out)
    }
  } else if (typeof value === 'string' || typeof value === 'number') {
    out.push(...String(value).split(/\s+/).filter(Boolean))
  } else if (typeof value === 'object') {
    for (const [key, enabled] of Object.entries(value)) {
      if (enabled) {
        out.push(...key.split(/\s+/).filter(Boolean))
      }
    }
  }
  return out
}

function valueKey(value: unknown) {
  return value === false ? 'false' : value === true ? 'true' : value === 0 ? '0' : value
}

const SIZE_TOKEN = /^(?:\d*x[sl]|sm|md|lg)$/

// A `*Size` slot such as Button's `leadingAvatarSize` passes a size (`2xs`) to a child component: every value it gets is a size token
function holdsSize(theme: InspectableTheme, slot: string) {
  if (!slot.endsWith('Size')) {
    return false
  }
  const values = [
    theme.slots![slot],
    ...Object.values(theme.variants ?? {}).flatMap(values => Object.values(values ?? {}).map(value => partValue(value, slot))),
    ...(theme.compoundVariants ?? []).flatMap(compound => [partValue(compound.class, slot), partValue(compound.className, slot)])
  ]
  return values.every(value => classList(value).every(token => SIZE_TOKEN.test(token)))
}

/** Slots of the theme (plus `base` when only the top-level `base` holds it), without the slots that hold a size; a slotless theme has only `base` */
export function themeParts(theme: InspectableTheme): string[] {
  if (isEmpty(theme.slots)) {
    return ['base']
  }
  const slots = Object.keys(theme.slots!).filter(slot => !holdsSize(theme, slot))
  return theme.base && !slots.includes('base') ? ['base', ...slots] : slots
}

export function themeVariantKeys(theme: InspectableTheme): VariantKey[] {
  return Object.entries(theme.variants ?? {})
    .filter(([, values]) => !isEmpty(values))
    .map(([key, values]) => {
      const keys = Object.keys(values)
      const boolean = keys.every(value => value === 'true' || value === 'false')
      const fallback = theme.defaultVariants?.[key]
      return {
        key,
        values: keys,
        boolean,
        ...(fallback !== undefined && fallback !== null ? { default: fallback as VariantValue } : {})
      }
    })
}

const LEADING_KEYS = ['color', 'variant', 'size']
const TRAILING_KEYS = ['fieldGroup']

/** The Preview order: Color, Variant, Size, then the other keys in theme order, Field group last */
export function sortVariantKeys<Key extends Pick<VariantKey, 'key'>>(keys: Key[]): Key[] {
  const rank = (key: string) => LEADING_KEYS.includes(key) ? LEADING_KEYS.indexOf(key) - LEADING_KEYS.length : TRAILING_KEYS.includes(key) ? 1 : 0
  return keys.map((key, index) => ({ key, index })).sort((a, b) => rank(a.key.key) - rank(b.key.key) || a.index - b.index).map(({ key }) => key)
}

/** The combination a component gets with no props: `defaultVariants`, booleans off */
export function defaultCombo(theme: InspectableTheme): PreviewCombo {
  return Object.fromEntries(themeVariantKeys(theme).map(({ key, boolean, default: fallback }) => [key, fallback ?? (boolean ? false : undefined)]))
}

/** A full preview for `theme`: the values of `props` the theme knows (e.g. an instance's props), defaults for the rest */
export function previewCombo(theme: InspectableTheme, props: Record<string, unknown> = {}): PreviewCombo {
  const combo = defaultCombo(theme)
  for (const { key, values, boolean } of themeVariantKeys(theme)) {
    const value = props[key]
    if (boolean ? typeof value === 'boolean' : typeof value === 'string' && values.includes(value)) {
      combo[key] = value as VariantValue
    }
  }
  return combo
}

// tailwind-variants' `getVariantValue`: the prop, else the default, else the `false` key
function variantLookup(theme: InspectableTheme, key: string, combo: PreviewCombo) {
  const values = theme.variants?.[key]
  if (isEmpty(values)) {
    return
  }
  const prop = combo[key]
  if (prop === null) {
    return
  }
  const resolved = prop !== undefined ? valueKey(prop) : valueKey(theme.defaultVariants?.[key])
  const name = String(resolved || 'false')
  return name in values! ? { name, value: values![name] } : undefined
}

// The props compounds are matched against: defaults under the combination
function compoundProps(theme: InspectableTheme, combo: PreviewCombo) {
  const props: Record<string, unknown> = { ...theme.defaultVariants }
  for (const [key, value] of Object.entries(combo)) {
    if (value !== undefined) {
      props[key] = value
    }
  }
  return props
}

// tailwind-variants' compound matching: `false` / `null` match an unset prop
function compoundMatches(compound: Record<string, unknown>, props: Record<string, unknown>) {
  for (const [key, expected] of Object.entries(compound)) {
    if (key === 'class' || key === 'className') {
      continue
    }
    const actual = props[key]
    if (Array.isArray(expected)) {
      if (!expected.includes(actual)) {
        return false
      }
      continue
    }
    if ((expected == null || expected === false) && (actual == null || actual === false)) {
      continue
    }
    if (actual !== expected) {
      return false
    }
  }
  return true
}

// A string value belongs to `base`; an object holds one value per slot
function partValue(value: unknown, part: string) {
  if (typeof value === 'string' || Array.isArray(value)) {
    return part === 'base' ? value : undefined
  }
  if (value && typeof value === 'object') {
    return (value as Record<string, unknown>)[part]
  }
}

interface Layer {
  source: RowSource
  classes: string[]
}

function partLayers(theme: InspectableTheme, part: string, combo: PreviewCombo): Layer[] {
  const layers: Layer[] = []
  const own = isEmpty(theme.slots) ? theme.base : part === 'base' ? [theme.base, theme.slots!.base] : theme.slots![part]
  layers.push({ source: 'slot', classes: classList(own) })

  for (const key of Object.keys(theme.variants ?? {})) {
    const match = variantLookup(theme, key, combo)
    if (match) {
      layers.push({ source: `variant:${key}=${match.name}`, classes: classList(partValue(match.value, part)) })
    }
  }

  const props = compoundProps(theme, combo)
  theme.compoundVariants?.forEach((compound, index) => {
    if (compoundMatches(compound, props)) {
      layers.push({ source: `compound:${index}`, classes: [...classList(partValue(compound.class, part)), ...classList(partValue(compound.className, part))] })
    }
  })

  return layers.filter(layer => layer.classes.length)
}

/**
 * The classes `part` ends up with for `combo`, in the order the component renders them, after the
 * same tailwind-merge pass as the component: overridden classes are gone. Each surviving class keeps
 * the layer it came from (the last one, when several layers repeat it).
 */
export function resolvePart(theme: InspectableTheme, part: string, combo: PreviewCombo, merge: MergeClasses = defaultMerge): ClassRow[] {
  const tokens = partLayers(theme, part, combo).flatMap(layer => layer.classes.map(cls => ({ cls, source: layer.source })))
  if (!tokens.length) {
    return []
  }

  const sources = new Map(tokens.map(token => [token.cls, token.source]))
  return merge(tokens.map(token => token.cls).join(' '))
    .split(' ')
    .filter(Boolean)
    .map(cls => ({ label: classLabel(cls), class: cls, source: sources.get(cls)!, part }))
}

// Whether a value of `key` (a variant value, or a compound that names it) gives `part` classes; any part when none is given
function keyReachesPart(theme: InspectableTheme, key: string, part?: string) {
  const reaches = (value: unknown) => part === undefined
    ? classList(typeof value === 'object' && value && !Array.isArray(value) ? Object.values(value) : value).length > 0
    : classList(partValue(value, part)).length > 0
  return Object.values(theme.variants?.[key] ?? {}).some(reaches)
    || (theme.compoundVariants ?? []).some(compound => key in compound && (reaches(compound.class) || reaches(compound.className)))
}

/**
 * Every combination of the variant keys that give `part` classes (any part when `part` is left out): each value of a
 * non-boolean key (plus unset for keys without a default), on / off for a boolean. The other keys stay at their
 * default (booleans off): they cannot change what `part` resolves to. Button Base: 3 × 7 × 6 × 5 × 2 × 2 = 2520 combinations.
 */
export function allCombos(theme: InspectableTheme, part?: string): PreviewCombo[] {
  let combos: PreviewCombo[] = [{}]
  for (const { key, values, boolean, default: fallback } of themeVariantKeys(theme)) {
    const options: Array<VariantValue | undefined> = !keyReachesPart(theme, key, part)
      ? [fallback ?? (boolean ? false : undefined)]
      : boolean ? [false, true] : fallback === undefined ? [undefined, ...values] : values
    combos = combos.flatMap(combo => options.map(value => ({ ...combo, [key]: value })))
  }
  return combos
}

// `partLayers` flattened, with the part's rules read once: a combination's classes in merge order
function partResolver(theme: InspectableTheme, part: string) {
  const own = partLayers(theme, part, {}).find(layer => layer.source === 'slot')?.classes ?? []
  const variants = Object.entries(theme.variants ?? {}).flatMap(([key, values]) => {
    const classes = Object.fromEntries(Object.entries(values ?? {}).map(([name, value]) => [name, classList(partValue(value, part))]))
    return Object.values(classes).some(list => list.length) ? [{ key, classes }] : []
  })
  const compounds = (theme.compoundVariants ?? []).flatMap((compound) => {
    const classes = [...classList(partValue(compound.class, part)), ...classList(partValue(compound.className, part))]
    return classes.length ? [{ compound, classes }] : []
  })

  return (combo: PreviewCombo) => {
    const tokens = [...own]
    for (const { key, classes } of variants) {
      const match = variantLookup(theme, key, combo)
      if (match) {
        tokens.push(...classes[match.name]!)
      }
    }
    const props = compoundProps(theme, combo)
    for (const { compound, classes } of compounds) {
      if (compoundMatches(compound, props)) {
        tokens.push(...classes)
      }
    }
    return tokens
  }
}

interface PartCombos {
  /** Distinct classes of every rule of the part */
  classes: string[]
  /** For each combination, the classes of its layers in merge order */
  tokens: string[][]
  varies: Map<string, boolean>
}

const combosCache = new WeakMap<InspectableTheme, Map<string, PartCombos>>()

function partCombos(theme: InspectableTheme, part: string): PartCombos {
  let byPart = combosCache.get(theme)
  if (!byPart) {
    byPart = new Map()
    combosCache.set(theme, byPart)
  }
  let entry = byPart.get(part)
  if (!entry) {
    const classes = new Set<string>()
    const tokens = allCombos(theme, part).map(partResolver(theme, part))
    for (const list of tokens) {
      for (const cls of list) {
        classes.add(cls)
      }
    }
    entry = { classes: [...classes], tokens, varies: new Map() }
    byPart.set(part, entry)
  }
  return entry
}

// Same tailwind-merge group (and modifiers): each one replaces the other
function sameProperty(a: string, b: string, merge: MergeClasses) {
  return a === b || (merge(`${a} ${b}`) === b && merge(`${b} ${a}`) === a)
}

/**
 * Whether the row's property (its tailwind-merge group) resolves to more than one class across {@link allCombos}:
 * in each combination the property takes the last class of that group, as tailwind-merge keeps it. Combinations
 * where the property is absent do not count. Memoized per theme, part and class (Button Base: ~60 ms for all its rows the first time, in node).
 */
export function variesFor(theme: InspectableTheme, part: string, row: Pick<ClassRow, 'class'>, merge: MergeClasses = defaultMerge): boolean {
  const entry = partCombos(theme, part)
  let varies = entry.varies.get(row.class)
  if (varies === undefined) {
    const modifiers = splitModifiers(row.class).modifiers.join(':')
    const group = new Set(entry.classes.filter(cls => splitModifiers(cls).modifiers.join(':') === modifiers && sameProperty(cls, row.class, merge)))
    const resolved = new Set<string>()
    for (const list of entry.tokens) {
      const winner = list.findLast(cls => group.has(cls))
      if (winner) {
        resolved.add(winner)
      }
    }
    varies = resolved.size > 1
    entry.varies.set(row.class, varies)
  }
  return varies
}

/** Every part with its human name and class count for `combo` */
export function summarizeParts(theme: InspectableTheme, combo: PreviewCombo, merge: MergeClasses = defaultMerge): PartSummary[] {
  return themeParts(theme).map(part => ({ part, label: partLabel(part), count: resolvePart(theme, part, combo, merge).length }))
}

/** The part of `GET /api/theme-map`'s response the join reads (see `server/utils/theme-source-map.ts`) */
export interface SourceMapLike {
  layers: Array<{
    source: string
    part: string
    classes: Array<{ class: string, kind: 'literal' | 'locked', line: number, helper?: string | null }>
  }>
}

/** Where the theme file writes a row's class: `kind: 'locked'` when a helper or expression produces it */
export function findSourceClass<Map extends SourceMapLike>(map: Map, row: ClassRow): Map['layers'][number]['classes'][number] | undefined {
  return map.layers.find(layer => layer.source === row.source && layer.part === row.part)?.classes.find(cls => cls.class === row.class)
}

/** `leadingIcon` → `Leading icon` */
export function partLabel(part: string) {
  const words = part.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const TEXT_SIZE = /^text-(?:xs|sm|base|lg|xl|\dxl|\[length:.+\]|\(length:.+\))$/
const TEXT_OTHER = /^text-(?:left|center|right|start|end|justify|wrap|nowrap|balance|pretty|ellipsis|clip|shadow.*)$/
const WEIGHT = /^font-(?:thin|extralight|light|normal|medium|semibold|bold|extrabold|black|\[\d+\]|\(weight:.+\))$/

// Splits `hover:bg-x` into `['hover']` and `bg-x`, ignoring colons inside brackets and parentheses
function splitModifiers(cls: string) {
  const modifiers: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < cls.length; i++) {
    const char = cls[i]
    if (char === '[' || char === '(') {
      depth++
    } else if (char === ']' || char === ')') {
      depth--
    } else if (char === ':' && depth === 0) {
      modifiers.push(cls.slice(start, i))
      start = i + 1
    }
  }
  return { modifiers, utility: cls.slice(start) }
}

/** A utility with no condition (`hover:`, `supports-[…]:`) that is not a custom property: a class a list option can replace */
export function isPlainUtility(cls: string) {
  const { modifiers, utility } = splitModifiers(cls)
  return !modifiers.length && !utility.startsWith('[')
}

/** Plain label for one class, from the spec's prefix table; a `supports-[…]` condition does not change it */
export function classLabel(cls: string): ClassLabel {
  const { modifiers: all, utility: raw } = splitModifiers(cls)
  const modifiers = all.filter(modifier => !modifier.startsWith('supports-'))
  if (modifiers.includes('hover')) {
    return 'Hover'
  }
  if (modifiers.includes('focus-visible') || modifiers.includes('focus')) {
    return 'Focus'
  }
  if (modifiers.includes('active')) {
    return 'Pressed'
  }
  if (modifiers.includes('disabled') || modifiers.includes('aria-disabled')) {
    return 'Disabled'
  }
  if (modifiers.length) {
    return 'Other'
  }

  const utility = raw.replace(/^!/, '').replace(/!$/, '').replace(/^-/, '')
  if (/^\[--[\w-]*radius[\w-]*:/.test(utility)) {
    return 'Radius'
  }
  if (/^\[--p[xy]:/.test(utility)) {
    return 'Padding'
  }
  if (utility.startsWith('bg-')) {
    return 'Fill'
  }
  if (utility.startsWith('text-')) {
    return TEXT_SIZE.test(utility) ? 'Text size' : TEXT_OTHER.test(utility) ? 'Other' : 'Text'
  }
  if (/^rounded(?:-|$)/.test(utility)) {
    return 'Radius'
  }
  if (/^p[xytrbles]?-/.test(utility)) {
    return 'Padding'
  }
  if (utility.startsWith('gap-')) {
    return 'Gap'
  }
  if (WEIGHT.test(utility)) {
    return 'Weight'
  }
  if (/^outline(?:-|$)/.test(utility)) {
    return 'Focus'
  }
  if (/^(?:transition|duration-|ease-|delay-|animate-)/.test(utility)) {
    return 'Motion'
  }
  if (utility.startsWith('size-')) {
    return 'Size'
  }
  if (/^m[se]-/.test(utility)) {
    return 'Inset'
  }
  if (/^shrink(?:-|$)/.test(utility)) {
    return 'Shrink'
  }
  return 'Other'
}

/** Rows in {@link CLASS_LABELS} order; rows with the same label keep their render order */
export function sortClassRows<Row extends Pick<ClassRow, 'label'>>(rows: Row[]): Row[] {
  return rows.map((row, index) => ({ row, index }))
    .sort((a, b) => CLASS_LABELS.indexOf(a.row.label) - CLASS_LABELS.indexOf(b.row.label) || a.index - b.index)
    .map(({ row }) => row)
}
