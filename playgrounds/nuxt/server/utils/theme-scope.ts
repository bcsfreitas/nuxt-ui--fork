import { twMerge } from 'tailwind-merge'

/** Variant key → value picked in "Applies to"; empty means every instance */
export type ThemeScope = Record<string, string | boolean>

export interface ThemeRule {
  /** `slot`, `variant:<key>=<value>` or `compound:<index>` in the evaluated `compoundVariants` */
  source: string
  part: string
  /** The variant values the rule needs; a compound condition can list several values */
  conditions: Record<string, unknown>
  classes: string[]
  /** Merge order inside a part: slot, then variants by key, then compounds by index */
  order: number
}

export interface OverridingRule {
  source: string
  part: string
  /** The class of the rule that wins over the edited value */
  class: string
  conditions: Record<string, unknown>
  /** Every instance the rule reaches is inside the scope, so rewriting it changes nothing outside */
  inside: boolean
}

const COMPOUND_ORDER = 1_000_000

function splitClasses(value: unknown): string[] {
  if (typeof value === 'string') {
    return value.split(/\s+/).filter(Boolean)
  }
  if (Array.isArray(value)) {
    return value.flatMap(splitClasses)
  }
  return []
}

function partsOf(value: unknown): Array<[string, string[]]> {
  if (typeof value === 'string' || Array.isArray(value)) {
    return [['base', splitClasses(value)]]
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).map(([part, classes]) => [part, splitClasses(classes)])
  }
  return []
}

/** The class rules of an evaluated theme, in the order tailwind-variants merges them */
export function themeRules(theme: Record<string, any>): ThemeRule[] {
  const rules: ThemeRule[] = []
  const slots = theme.slots && typeof theme.slots === 'object' ? theme.slots : { base: theme.base }
  for (const [part, value] of Object.entries(slots)) {
    rules.push({ source: 'slot', part, conditions: {}, classes: splitClasses(value), order: 0 })
  }
  Object.entries(theme.variants ?? {}).forEach(([key, values], index) => {
    for (const [name, value] of Object.entries(values as Record<string, unknown>)) {
      for (const [part, classes] of partsOf(value)) {
        rules.push({ source: `variant:${key}=${name}`, part, conditions: { [key]: name }, classes, order: index + 1 })
      }
    }
  })
  const compounds = Array.isArray(theme.compoundVariants) ? theme.compoundVariants as Array<Record<string, unknown>> : []
  compounds.forEach((item, index) => {
    const { class: classValue, className, ...conditions } = item
    for (const [part, classes] of partsOf(classValue ?? className)) {
      rules.push({ source: `compound:${index}`, part, conditions, classes, order: COMPOUND_ORDER + index })
    }
  })
  return rules
}

/** `later` wins over `earlier` in tailwind-merge: same property, same modifiers */
export function classOverrides(later: string, earlier: string) {
  return later !== earlier && !twMerge(`${earlier} ${later}`).split(' ').includes(earlier)
}

function values(condition: unknown) {
  return (Array.isArray(condition) ? condition : [condition]).map(String)
}

function reaches(conditions: Record<string, unknown>, scope: ThemeScope) {
  return Object.entries(scope).every(([key, value]) => !(key in conditions) || values(conditions[key]).includes(String(value)))
}

function within(conditions: Record<string, unknown>, scope: ThemeScope) {
  return Object.entries(scope).every(([key, value]) => key in conditions && values(conditions[key]).every(item => item === String(value)))
}

function sameConditions(conditions: Record<string, unknown>, scope: ThemeScope) {
  const keys = Object.keys(conditions)
  return keys.length === Object.keys(scope).length && within(conditions, scope)
}

/**
 * The rule an edit at this scope writes to: the slot for an empty scope, the variant value for one key, the compound
 * with exactly those keys for several (`compound:new` when none exists yet: it is appended, so it merges last).
 */
export function scopeTarget(theme: Record<string, any>, scope: ThemeScope) {
  const keys = Object.keys(scope)
  if (!keys.length) {
    return 'slot'
  }
  if (keys.length === 1) {
    return `variant:${keys[0]}=${String(scope[keys[0]!])}`
  }
  const compounds = Array.isArray(theme.compoundVariants) ? theme.compoundVariants as Array<Record<string, unknown>> : []
  const index = compounds.findIndex(({ class: _class, className: _className, ...conditions }) => sameConditions(conditions, scope))
  return index === -1 ? 'compound:new' : `compound:${index}`
}

/** Merge order of a rule's source inside a part (`compound:new` merges last) */
export function ruleOrder(theme: Record<string, any>, source: string) {
  if (source === 'slot') {
    return 0
  }
  if (source === 'compound:new') {
    return Number.POSITIVE_INFINITY
  }
  if (source.startsWith('compound:')) {
    return COMPOUND_ORDER + Number(source.slice('compound:'.length))
  }
  const key = source.slice('variant:'.length).split('=')[0]
  return Object.keys(theme.variants ?? {}).indexOf(key!) + 1
}

/**
 * The rules that keep instances inside `scope` from showing `to` on `part`: they merge after the edited rule
 * (`target`, by default the one {@link scopeTarget} picks), reach at least one instance of the scope and set a
 * class tailwind-merge puts in the same group. `inside: false` marks rules that also reach instances outside it.
 */
export function findOverridingRules(theme: Record<string, any>, edit: { part: string, to: string, scope: ThemeScope, target?: string }): OverridingRule[] {
  const target = edit.target ?? scopeTarget(theme, edit.scope)
  const after = ruleOrder(theme, target)
  const found: OverridingRule[] = []
  for (const rule of themeRules(theme)) {
    if (rule.part !== edit.part || rule.source === target || rule.order <= after || !reaches(rule.conditions, edit.scope)) {
      continue
    }
    const winner = rule.classes.findLast(name => classOverrides(name, edit.to))
    if (winner) {
      found.push({ source: rule.source, part: rule.part, class: winner, conditions: rule.conditions, inside: within(rule.conditions, edit.scope) })
    }
  }
  return found
}
