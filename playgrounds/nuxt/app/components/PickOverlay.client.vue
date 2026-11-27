<script setup lang="ts">
import { useEventListener, useRafFn } from '@vueuse/core'
import { useDesignTarget } from '../composables/useDesignTarget'
import { loadTheme } from '../composables/useInspectedTheme'
import { findPick, pickPreview } from '../utils/pick-part'
import type { PickedPart, PickInstance } from '../utils/pick-part'
import { partLabel, themeParts } from '../utils/theme-inspect'
import type { InspectableTheme, PreviewCombo } from '../utils/theme-inspect'

interface Instance extends PickInstance {
  subTree?: { el?: unknown, children?: unknown }
}

const AREA_SELECTOR = '[data-copy-element-area]'
const TAG_HEIGHT = 24

const emit = defineEmits<{
  close: []
}>()

/** Selected part of the Design tab */
const part = defineModel<string>('part', { required: true })
/** Preview combination of the Design tab */
const preview = defineModel<PreviewCombo>('preview', { required: true })

const target = useDesignTarget()
const theme = shallowRef<InspectableTheme>()
const hovered = shallowRef<PickedPart<Element>>()
const rect = ref<DOMRect>()

watch(() => target.value?.slug, async (slug) => {
  theme.value = undefined
  const loaded = slug ? await loadTheme(slug, true).catch(() => undefined) : undefined
  if (slug === target.value?.slug) {
    theme.value = loaded
  }
}, { immediate: true })

function isElement(value: unknown): value is HTMLElement | SVGElement {
  return value instanceof HTMLElement || value instanceof SVGElement
}

function rootElement(instance: Instance) {
  const el = instance.subTree?.el
  if (isElement(el)) {
    return el
  }
  const children = instance.subTree?.children
  if (Array.isArray(children)) {
    return children.map(child => (child as { el?: unknown })?.el).find(isElement)
  }
  return undefined
}

function pickAt(element: EventTarget | null) {
  if (!theme.value || !target.value || !(element instanceof Element)) {
    return undefined
  }
  const area = element.closest(AREA_SELECTOR)
  return area ? findPick(element, { name: target.value.name, parts: themeParts(theme.value), area }) : undefined
}

// Runs every frame: the part moves with scroll, window resize, the panel splitter and HMR re-renders alike
function measure() {
  if (hovered.value && !hovered.value.element.isConnected) {
    hovered.value = undefined
  }
  const next = hovered.value?.element.getBoundingClientRect()
  const current = rect.value
  if (next?.top !== current?.top || next?.left !== current?.left || next?.width !== current?.width || next?.height !== current?.height) {
    rect.value = next
  }
}

function onPointerMove(event: PointerEvent) {
  const next = pickAt(event.target)
  if (next?.element !== hovered.value?.element || next?.part !== hovered.value?.part) {
    hovered.value = next
  }
  measure()
}

// Keeps the page's own handlers (navigation, menus, focus) from running on a pickable part
function onPress(event: Event) {
  const pick = pickAt(event.target)
  if (!pick) {
    return
  }
  event.preventDefault()
  event.stopImmediatePropagation()

  // Selects on pointerdown: disabled buttons (e.g. loading) never get a click
  if (event.type === 'pointerdown' && (event as PointerEvent).button === 0 && theme.value) {
    part.value = pick.part
    preview.value = pickPreview(theme.value, pick.owner, rootElement(pick.owner as Instance))
    hovered.value = pick
    measure()
  }
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    emit('close')
  }
}

function clear() {
  hovered.value = undefined
  rect.value = undefined
}

useEventListener(window, 'pointermove', onPointerMove, { capture: true, passive: true })
for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'auxclick', 'dblclick']) {
  useEventListener(window, type, onPress, { capture: true })
}
useEventListener(window, 'keydown', onKeydown, { capture: true })
useEventListener(document.documentElement, 'pointerleave', clear, { passive: true })
useRafFn(measure)

const outlineStyle = computed(() => rect.value && {
  top: `${rect.value.top - 2}px`,
  left: `${rect.value.left - 2}px`,
  width: `${rect.value.width + 4}px`,
  height: `${rect.value.height + 4}px`
})

const tagStyle = computed(() => {
  if (!rect.value) {
    return undefined
  }
  const above = rect.value.top - TAG_HEIGHT - 4 >= 0
  const rtl = document.documentElement.dir === 'rtl'
  return {
    top: above ? `${rect.value.top - 4}px` : `${rect.value.bottom + 4}px`,
    left: rtl ? `${rect.value.right + 2}px` : `${rect.value.left - 2}px`,
    transform: `translate(${rtl ? '-100%' : '0'}, ${above ? '-100%' : '0'})`
  }
})
</script>

<template>
  <Teleport to="body">
    <template v-if="hovered && rect">
      <div
        data-pick-overlay
        class="fixed z-50 pointer-events-none rounded-xs ring-2 ring-info"
        :style="outlineStyle"
      />
      <span
        data-pick-overlay
        class="fixed z-50 pointer-events-none rounded-sm bg-info px-1.5 py-0.5 text-xs font-medium text-inverted whitespace-nowrap"
        :style="tagStyle"
      >
        {{ partLabel(hovered.part) }}
      </span>
    </template>
  </Teleport>
</template>
