import { computed, ref } from 'vue'
import { themePropsKey } from '../utils/preview-content'

// The props the Design tab's Preview adds to the page's instances, for the component `name`
const name = ref<string>()
const values = ref<Record<string, unknown>>({})

/**
 * Content the Preview switches on (a leading icon, a description…) for the Design target. app.vue passes `props` to a
 * `<UTheme>` around the page, so it reaches every instance on any page, and an instance's own prop still wins.
 */
export function usePreviewContent() {
  function set(component: string, key: string, value: unknown) {
    if (name.value !== component) {
      name.value = component
      values.value = {}
    }
    const next = { ...values.value }
    if (value === undefined) {
      Reflect.deleteProperty(next, key)
    } else {
      next[key] = value
    }
    values.value = next
  }

  function reset() {
    name.value = undefined
    values.value = {}
  }

  const props = computed(() => name.value && Object.keys(values.value).length ? { [themePropsKey(name.value)]: values.value } : undefined)

  return { name, values, set, reset, props }
}
