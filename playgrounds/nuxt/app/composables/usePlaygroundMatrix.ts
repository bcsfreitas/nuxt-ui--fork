import type { Ref } from 'vue'
import { shallowRef, watch } from 'vue'
import { applyAttrsPatch, attrsPatch, pageCombo } from '../utils/matrix-sync'
import type { MatrixAttrs, MatrixEntry } from '../utils/matrix-sync'
import type { PreviewCombo, VariantKey } from '../utils/theme-inspect'

const entries: MatrixEntry[] = []
const current = shallowRef<MatrixEntry>()

/** Called by `<Matrix>` on mount: the last mounted Matrix is the one the Design tab drives. Returns the unregister. */
export function registerMatrix(attrs: MatrixAttrs) {
  const entry: MatrixEntry = { attrs, owned: Object.keys(attrs) }
  entries.push(entry)
  current.value = entry
  return () => {
    const index = entries.indexOf(entry)
    if (index !== -1) {
      entries.splice(index, 1)
    }
    current.value = entries.at(-1)
  }
}

/** The attrs of the page's `<Matrix>` (undefined when the page has none) */
export function usePlaygroundMatrix() {
  return current
}

/**
 * Two-way sync between the Design tab's Preview and the page's Matrix: a Preview change narrows the page
 * (see `attrsPatch`), and a page key holding one value (its Navbar select) sets the Preview.
 */
export function usePreviewPageSync({ theme, keys, preview }: { theme: Ref<unknown>, keys: Ref<VariantKey[]>, preview: Ref<PreviewCombo> }) {
  // Tracks the page only: a Preview change must reach the page before the page is read back
  watch(() => current.value && pageCombo(keys.value, current.value.attrs), (page) => {
    const diff = Object.entries(page ?? {}).filter(([key, value]) => preview.value[key] !== value)
    if (diff.length) {
      preview.value = { ...preview.value, ...Object.fromEntries(diff) }
    }
  })

  // A new theme or page resets the Preview itself (DesignTab): only a change of the same component reaches the page
  watch([preview, theme, current], ([next, value, entry], [prev, before, previous]) => {
    if (!entry || !value || value !== before || entry !== previous) {
      return
    }
    applyAttrsPatch(entry.attrs, attrsPatch(keys.value, entry, prev, next))
  })
}
