import { onScopeDispose, ref, shallowRef, toValue, watch } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import type { DesignTarget } from '../utils/design-target'
import type { InspectableTheme, SourceMapLike } from '../utils/theme-inspect'

// The evaluated themes the page imports as `#build/ui/<slug>`, nested ones (`content/content-navigation`) included
const themes = import.meta.glob<string>('#build/ui/**/*.ts', { query: '?url', import: 'default', eager: true })

/** The evaluated theme `#build/ui/<slug>`; `fresh` adds `?t=` to get the module as updated by HMR instead of the page's first instance */
export async function loadTheme(slug: string, fresh = false) {
  const suffix = `/ui/${slug}.ts`
  const url = Object.entries(themes).find(([id]) => id.endsWith(suffix))?.[1]
  if (!url) {
    return
  }
  const module = await import(/* @vite-ignore */ fresh ? `${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}` : url)
  return module.default as InspectableTheme
}

/**
 * The evaluated theme of the Design tab's component and its source map (`GET /api/theme-map`).
 * Both reload when `version` changes (the saved theme text) and after an HMR update of a theme file.
 */
export function useInspectedTheme(target: MaybeRefOrGetter<DesignTarget | undefined>, version: MaybeRefOrGetter<string>) {
  const theme = shallowRef<InspectableTheme>()
  const map = shallowRef<SourceMapLike>()
  const updates = ref(0)
  let request = 0

  if (import.meta.hot) {
    const onUpdate = (payload: { updates: Array<{ path: string }> }) => {
      if (payload.updates.some(update => /\/(?:src\/theme|\.nuxt\/ui)\//.test(update.path))) {
        updates.value++
      }
    }
    import.meta.hot.on('vite:afterUpdate', onUpdate)
    onScopeDispose(() => import.meta.hot?.off('vite:afterUpdate', onUpdate))
  }

  watch(() => [toValue(target)?.slug, toValue(version), updates.value] as const, async ([slug]) => {
    const current = ++request
    if (!slug) {
      theme.value = undefined
      map.value = undefined
      return
    }

    const [loaded, located] = await Promise.all([
      loadTheme(slug, current > 1).catch(() => undefined),
      fetch(`/api/theme-map?route=${encodeURIComponent(`/components/${slug}`)}`)
        .then(response => response.ok ? response.json() as Promise<SourceMapLike> : undefined)
        .catch(() => undefined)
    ])
    if (current === request) {
      theme.value = loaded
      map.value = located
    }
  }, { immediate: true })

  return { theme, map }
}
