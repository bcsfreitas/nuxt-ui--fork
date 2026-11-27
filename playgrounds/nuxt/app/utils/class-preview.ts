import type { MergeClasses, PreviewCombo, VariantKey } from './theme-inspect'

/** One "Applies to" chip: a variant key at the preview's value */
export interface ScopeChip {
  key: string
  value: string
  label: string
}

/** "Applies to" as `POST /api/theme-edit` takes it: variant key → value; `{}` = every instance */
export type EditScope = Record<string, string>

const SCOPE_KEYS = ['size', 'variant', 'color']

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

/** The chips for the preview's size, variant and color, for the keys the theme has */
export function scopeChips(keys: VariantKey[], preview: PreviewCombo): ScopeChip[] {
  return SCOPE_KEYS.flatMap((key) => {
    const value = preview[key]
    if (!keys.some(variant => variant.key === key) || typeof value !== 'string') {
      return []
    }
    return [{ key, value, label: key === 'size' ? `Size ${value.toUpperCase()}` : capitalize(value) }]
  })
}

/** The scope of the chips that are on: none = every instance */
export function scopeOf(chips: ScopeChip[], selected: string[]): EditScope {
  return Object.fromEntries(chips.filter(chip => selected.includes(chip.key)).map(chip => [chip.key, chip.value]))
}

/** Whether an instance with this combination is inside the scope */
export function scopeCovers(scope: EditScope, combo: PreviewCombo): boolean {
  return Object.entries(scope).every(([key, value]) => combo[key] === value)
}

/** An element's class with `to` in place of the row's class, or of the class that sets the same property */
export function previewClassName(className: string, from: string, to: string, merge: MergeClasses): string {
  const rest = className.split(/\s+/).filter(cls => cls && cls !== from).join(' ')
  return merge(`${rest} ${to}`)
}
