import { onScopeDispose, shallowRef, toValue, watch } from 'vue'
import type { MaybeRefOrGetter, Ref } from 'vue'
import type { DesignTarget } from './design-target'
import type { InspectableTheme, SourceMapLike } from './theme-inspect'

export interface InspectedTheme {
  theme: InspectableTheme | undefined
  map: SourceMapLike | undefined
}

/** The Theme buffer evaluated like the file once saved, and its source map (`POST /api/theme-map`); throws when the buffer does not evaluate */
export async function loadBufferTheme(slug: string, content: string): Promise<InspectedTheme> {
  const response = await fetch('/api/theme-map', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ route: `/components/${slug}`, content })
  })
  if (!response.ok) {
    throw new Error(`theme-map ${response.status}`)
  }
  const data = await response.json() as { theme?: InspectableTheme, map?: SourceMapLike }
  return { theme: data.theme, map: data.map }
}

export interface InspectedThemeOptions {
  target: MaybeRefOrGetter<DesignTarget | undefined>
  /** The Theme buffer of the target; `undefined` while the panel still holds another component's file */
  buffer: MaybeRefOrGetter<string | undefined>
  /** The theme file as last loaded or saved */
  saved: MaybeRefOrGetter<string>
  /** Bumped after an HMR update of a theme file */
  updates?: Ref<number>
  /** Wait after a buffer change before evaluating it, in ms */
  delay?: number
  /** The built module and its source map; `fresh` = after a change of the file */
  loadBuilt: (slug: string, fresh: boolean) => Promise<InspectedTheme>
  /** The buffer evaluated and its source map; throws when it does not evaluate */
  loadBuffer?: (slug: string, content: string) => Promise<InspectedTheme>
}

/**
 * The theme the Design tab inspects and its source map. While the buffer differs from the saved file both come from
 * the buffer (debounced, last request wins, the previous result kept while the buffer does not evaluate); otherwise
 * from the built module, reloaded when the saved file changes and after HMR.
 */
export function createInspectedTheme(options: InspectedThemeOptions) {
  const { delay = 150, loadBuilt, loadBuffer = loadBufferTheme } = options
  const theme = shallowRef<InspectableTheme>()
  const map = shallowRef<SourceMapLike>()
  let request = 0
  let builtLoads = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  // What the current result shows: the component, and the buffer text it was evaluated from (`undefined` = built module)
  let shown: { slug: string, content?: string } | undefined

  function cancel() {
    clearTimeout(timer)
    timer = undefined
  }

  function assign(current: number, result: InspectedTheme, slug: string, content?: string) {
    if (current !== request) {
      return
    }
    shown = { slug, content }
    theme.value = result.theme
    map.value = result.map
  }

  async function fromBuilt(current: number, slug: string) {
    assign(current, await loadBuilt(slug, builtLoads++ > 0), slug)
  }

  async function fromBuffer(current: number, slug: string, content: string) {
    timer = undefined
    let result: InspectedTheme
    try {
      result = await loadBuffer(slug, content)
    } catch {
      // Not readable (half-typed in the Code tab): keep the last result of this component
      if (current === request && shown?.slug !== slug) {
        await fromBuilt(current, slug)
      }
      return
    }
    assign(current, result, slug, content)
  }

  watch(() => [toValue(options.target)?.slug, toValue(options.buffer), toValue(options.saved), options.updates?.value] as const, async ([slug, buffer, saved, updates], previous) => {
    cancel()
    const current = ++request
    if (!slug) {
      shown = undefined
      theme.value = undefined
      map.value = undefined
      return
    }

    if (buffer !== undefined && buffer !== saved) {
      // A component's first result shows at once; later changes wait for typing to settle
      if (shown?.slug === slug) {
        timer = setTimeout(() => fromBuffer(current, slug, buffer), delay)
      } else {
        await fromBuffer(current, slug, buffer)
      }
      return
    }

    // Just saved: the result already shows the saved text; the built module catches up with the next HMR update
    const hmr = previous !== undefined && previous[3] !== updates
    if (!hmr && shown?.slug === slug && shown.content === saved) {
      return
    }
    await fromBuilt(current, slug)
  }, { immediate: true })

  onScopeDispose(cancel)

  return { theme, map }
}
