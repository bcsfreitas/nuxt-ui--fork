import { onScopeDispose, ref, toValue, watch } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import { useClipboard } from '@vueuse/core'
import { useColorMode } from '#imports'
import { copyTarget } from '../utils/copy-element'
import type { CopyTarget } from '../utils/copy-element'
import { serializeElementForPaper } from '../utils/paper-serialize'
import type { PickElement } from '../utils/pick-part'
import type { InspectableTheme, PreviewCombo } from '../utils/theme-inspect'

const AREA_SELECTOR = '[data-copy-element-area]'
const REFRESH_DELAY = 100

export interface CopyElementOptions {
  theme: MaybeRefOrGetter<InspectableTheme | undefined>
  /** Component name of the Design target, e.g. `Button` */
  name: MaybeRefOrGetter<string | undefined>
  preview: MaybeRefOrGetter<PreviewCombo>
  /** Copies this element instead of a Design target instance, e.g. a home tile; `undefined` falls back to the Design target */
  element?: () => CopyTarget<HTMLElement | SVGElement> | undefined
}

/**
 * The Design tab's "Copy element": copies one page instance of the target for Paper (the one matching the Preview,
 * see `copyTarget`). `available` follows the page as instances mount and unmount.
 */
export function useCopyElement(options: CopyElementOptions) {
  const colorMode = useColorMode()
  const toast = useToast()
  const { copy } = useClipboard({ legacy: true })
  const available = ref(false)

  function find() {
    const own = options.element?.()
    if (own) {
      return own
    }
    const theme = toValue(options.theme)
    const name = toValue(options.name)
    if (!theme || !name) {
      return undefined
    }
    const areas = Array.from(document.querySelectorAll(AREA_SELECTOR)) as unknown as PickElement[]
    return copyTarget(areas, { name, theme, preview: toValue(options.preview) }) as CopyTarget<PickElement & (HTMLElement | SVGElement)> | undefined
  }

  // One lookup per burst of page mutations
  let pending: ReturnType<typeof setTimeout> | undefined
  function refresh() {
    pending ??= setTimeout(() => {
      pending = undefined
      available.value = !!find()
    }, REFRESH_DELAY)
  }

  const observer = new MutationObserver(refresh)
  observer.observe(document.body, { childList: true, subtree: true })
  watch(() => [toValue(options.theme), toValue(options.name), options.element?.()], refresh, { immediate: true })

  onScopeDispose(() => {
    observer.disconnect()
    clearTimeout(pending)
  })

  async function copyElement() {
    const target = find()
    if (!target?.element.isConnected) {
      return
    }

    try {
      const result = serializeElementForPaper(target.element, colorMode.value === 'dark' ? 'dark' : 'light', { layerName: target.name })
      if (!result.html) {
        toast.add({ title: 'Nothing to copy', description: 'This element has no visible content.', icon: 'i-lucide-circle-alert', color: 'warning' })
        return
      }
      await copy(result.html)
      const literals = result.unmapped.length
      toast.add({
        title: 'Copied for Paper',
        description: literals ? `${literals} ${literals === 1 ? 'value has' : 'values have'} no token and stayed literal.` : 'Paste it into a Paper file.',
        icon: 'i-lucide-check',
        color: 'success'
      })
    } catch (error) {
      toast.add({ title: 'Copy failed', description: error instanceof Error ? error.message : String(error), icon: 'i-lucide-circle-x', color: 'error' })
    }
  }

  return { available, copy: copyElement }
}
