import { classOverrides, findOverridingRules, scopeTarget, themeRules } from '../../server/utils/theme-scope'
import type { OverridingRule } from '../../server/utils/theme-scope'
import { partLabel, themeVariantKeys } from './theme-inspect'
import type { InspectableTheme, SourceMapLike } from './theme-inspect'
import type { EditScope } from './class-preview'

/** The edit the popover is about to apply */
export interface ScopedEdit {
  part: string
  /** The row's class */
  from: string
  /** The row's source (`slot`, `variant:<k>=<v>`, `compound:<i>`) */
  source: string
  to: string
  scope: EditScope
}

/** `GET /api/theme-map`, with the `repeat` flag of compounds spread from a `.map()` */
export interface ScopeSourceMap extends SourceMapLike {
  layers: Array<SourceMapLike['layers'][number] & { repeat?: boolean }>
}

export interface WontChange {
  /** The narrower rules that keep their own class inside the scope (`findOverridingRules`) */
  rules: OverridingRule[]
  /** Their conditions in human words, each once: `Solid · Primary` */
  labels: string[]
  /** Replace too can rewrite them: some rule is inside the scope and none of those holds a locked class */
  replaceable: boolean
}

const LEADING_KEYS = ['variant', 'color', 'size']

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

/**
 * The rule `POST /api/theme-edit` writes the edit to (its `targetOf`): with no scope the slot when it holds the class
 * or the property, else the row's rule; otherwise `scopeTarget`, except that a compound spread from a `.map()` is not
 * reused, so the edit appends a new one.
 */
export function editTarget(theme: InspectableTheme, edit: ScopedEdit, map?: ScopeSourceMap) {
  if (!Object.keys(edit.scope).length) {
    const slot = themeRules(theme).find(rule => rule.source === 'slot' && rule.part === edit.part)
    return edit.source === 'slot' || slot?.classes.some(name => classOverrides(edit.to, name)) ? 'slot' : edit.source
  }
  const target = scopeTarget(theme, edit.scope)
  if (target.startsWith('compound:') && map?.layers.some(layer => layer.source === target && layer.repeat)) {
    return 'compound:new'
  }
  return target
}

/** A rule's conditions in human words, variant, color and size first: `Solid · Primary`, `Size SM · Block` */
export function comboLabel(theme: InspectableTheme, conditions: Record<string, unknown>) {
  const keys = themeVariantKeys(theme)
  const order = [...LEADING_KEYS, ...keys.map(key => key.key).filter(key => !LEADING_KEYS.includes(key))]
  const name = (key: string, value: unknown) => {
    if (keys.find(variant => variant.key === key)?.boolean || typeof value === 'boolean') {
      return String(value) === 'true' ? partLabel(key) : `No ${partLabel(key).toLowerCase()}`
    }
    return key === 'size' ? `Size ${String(value).toUpperCase()}` : capitalize(String(value))
  }
  return Object.keys(conditions)
    .sort((a, b) => order.indexOf(a) - order.indexOf(b))
    .map(key => Array.isArray(conditions[key]) ? (conditions[key] as unknown[]).map(value => name(key, value)).join(' / ') : name(key, conditions[key]))
    .join(' · ')
}

/**
 * The instances of the scope the edit will not reach: the narrower rules that set the same property after the rule
 * the edit writes, as `findOverridingRules` (the server's Replace too) finds them. `done` = rules an applied
 * Replace too already rewrote to `to` in the unsaved buffer.
 */
export function wontChange(theme: InspectableTheme, edit: ScopedEdit, options: { map?: ScopeSourceMap, done?: string[] } = {}): WontChange {
  const { map, done = [] } = options
  const target = editTarget(theme, edit, map)
  const rules = findOverridingRules(theme as Record<string, any>, { part: edit.part, to: edit.to, scope: edit.scope, target })
    .filter(rule => !done.includes(rule.source))
  const locked = (rule: OverridingRule) => map?.layers
    .find(layer => layer.source === rule.source && layer.part === rule.part)
    ?.classes.find(cls => cls.class === rule.class)?.kind === 'locked'
  const inside = rules.filter(rule => rule.inside)

  return {
    rules,
    labels: [...new Set(rules.map(rule => comboLabel(theme, rule.conditions)))],
    replaceable: inside.length > 0 && !inside.some(locked)
  }
}

/** `Solid · Neutral, Outline · Neutral +2 more won't change` */
export function wontChangeText(labels: string[], shown = 2) {
  const more = labels.length - shown
  return `${labels.slice(0, shown).join(', ')}${more > 0 ? ` +${more} more` : ''} won't change`
}
