import { onScopeDispose, ref } from 'vue'
import { createInspectedTheme } from '../utils/inspected-theme'
import type { InspectedTheme, InspectedThemeOptions } from '../utils/inspected-theme'
import type { InspectableTheme, SourceMapLike } from '../utils/theme-inspect'

/** The evaluated theme `#build/ui/<slug>`; `fresh` adds `?t=` to get the module as updated by HMR instead of the page's first instance */
export async function loadTheme(slug: string, fresh = false) {
  // Dev only: a production build keeps `#build` virtual, so the `?url` glob has no file to read and the build fails
  const themes: Record<string, string> = import.meta.dev ? (await import('../utils/theme-urls')).themeUrls : {}
  const suffix = `/ui/${slug}.ts`
  const url = Object.entries(themes).find(([id]) => id.endsWith(suffix))?.[1]
  if (!url) {
    return
  }
  const module = await import(/* @vite-ignore */ fresh ? `${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}` : url)
  return module.default as InspectableTheme
}

/** The theme as built for the page (`#build/ui/<slug>`) and its source map (`GET /api/theme-map`) */
export async function loadBuiltTheme(slug: string, fresh: boolean): Promise<InspectedTheme> {
  const [theme, map] = await Promise.all([
    loadTheme(slug, fresh).catch(() => undefined),
    fetch(`/api/theme-map?route=${encodeURIComponent(`/components/${slug}`)}`)
      .then(response => response.ok ? response.json() as Promise<SourceMapLike> : undefined)
      .catch(() => undefined)
  ])
  return { theme, map }
}

/** `createInspectedTheme` for the Design tab, also reloading after a Vite HMR update of `src/theme/*` or `.nuxt/ui/*` */
export function useInspectedTheme(options: Omit<InspectedThemeOptions, 'updates' | 'loadBuilt'>) {
  const updates = ref(0)

  if (import.meta.hot) {
    const onUpdate = (payload: { updates: Array<{ path: string }> }) => {
      if (payload.updates.some(update => /\/(?:src\/theme|\.nuxt\/ui)\//.test(update.path))) {
        updates.value++
      }
    }
    import.meta.hot.on('vite:afterUpdate', onUpdate)
    onScopeDispose(() => import.meta.hot?.off('vite:afterUpdate', onUpdate))
  }

  return createInspectedTheme({ ...options, updates, loadBuilt: loadBuiltTheme })
}
