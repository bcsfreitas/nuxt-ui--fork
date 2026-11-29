import type { PreviewCombo, VariantKey, VariantValue } from './theme-inspect'

/** The values a page renders its instances with, one list per prop (`<Matrix :attrs>`) */
export type MatrixAttrs = Record<string, unknown[]>

export interface MatrixEntry {
  attrs: MatrixAttrs
  /** Keys the page declared itself (its Navbar selects), read when the Matrix mounted */
  owned: string[]
}

export interface AttrsPatch {
  set: Record<string, unknown[]>
  remove: string[]
}

/** Variant keys that are not component props: the component gets them from a parent (UFieldGroup) */
export const PANEL_ONLY = ['fieldGroup']

function attrValue(key: VariantKey, value: unknown): VariantValue | undefined {
  if (key.boolean) {
    return value === true || value === 'true' ? true : value === false || value === 'false' ? false : undefined
  }
  return typeof value === 'string' && key.values.includes(value) ? value : undefined
}

/** The Preview values the page pins down: keys whose attrs hold exactly one valid value */
export function pageCombo(keys: VariantKey[], attrs: MatrixAttrs | undefined): PreviewCombo {
  const combo: PreviewCombo = {}
  if (!attrs) {
    return combo
  }
  for (const key of keys) {
    const values = attrs[key.key]
    if (!Array.isArray(values) || values.length !== 1) {
      continue
    }
    const value = attrValue(key, values[0])
    if (value !== undefined) {
      combo[key.key] = value
    }
  }
  return combo
}

/**
 * What the page's attrs need so its instances follow the Preview keys that changed from `prev` to `next`.
 * String keys reach the page only when the page has them; booleans reach every instance: On passes `true`,
 * Off removes the key (an instance that hard-codes the prop keeps it) unless the page owns the key.
 */
export function attrsPatch(keys: VariantKey[], entry: MatrixEntry, prev: PreviewCombo, next: PreviewCombo): AttrsPatch {
  const patch: AttrsPatch = { set: {}, remove: [] }
  for (const key of keys) {
    const value = next[key.key]
    if (PANEL_ONLY.includes(key.key) || value === prev[key.key] || value === undefined) {
      continue
    }
    const current = entry.attrs[key.key]
    const same = Array.isArray(current) && current.length === 1 && attrValue(key, current[0]) === value
    if (!key.boolean) {
      if (key.key in entry.attrs && !same) {
        patch.set[key.key] = [value]
      }
      continue
    }
    if (entry.owned.includes(key.key)) {
      if (!same) {
        patch.set[key.key] = [value]
      }
    } else if (value === true) {
      if (!same) {
        patch.set[key.key] = [true]
      }
    } else if (key.key in entry.attrs) {
      patch.remove.push(key.key)
    }
  }
  return patch
}

export function applyAttrsPatch(attrs: MatrixAttrs, patch: AttrsPatch) {
  for (const [key, value] of Object.entries(patch.set)) {
    attrs[key] = value
  }
  for (const key of patch.remove) {
    Reflect.deleteProperty(attrs, key)
  }
}
