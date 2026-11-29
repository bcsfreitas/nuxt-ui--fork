<script setup lang="ts">
import { useEventListener, useRafFn } from '@vueuse/core'
import { copyTarget } from '../../utils/copy-element'
import { firstRectIndex, highlightElements } from '../../utils/part-highlight'
import type { PickElement } from '../../utils/pick-part'
import { partLabel } from '../../utils/theme-inspect'
import type { InspectableTheme, PreviewCombo } from '../../utils/theme-inspect'
import PartOutline from './PartOutline.vue'
import type { OutlineRect } from './PartOutline.vue'

const props = defineProps<{
  /** The part to highlight on the page; none clears it */
  part?: string
  /** Highlights the instance "Copy element" copies instead, tagged with the component name */
  instance?: boolean
  theme?: InspectableTheme
  /** Component name of the Design target, e.g. `Button` */
  name?: string
  preview: PreviewCombo
  /** Pick mode is on: its own outline wins while the pointer is over the page */
  picking?: boolean
}>()

const AREA_SELECTOR = '[data-copy-element-area]'
const COLLECT_INTERVAL = 250

const pointerOnPage = ref(false)
const rects = shallowRef<OutlineRect[]>([])
let elements: Element[] = []
let collectedAt = 0

const active = computed(() => (!!props.part || props.instance) && !!props.theme && !!props.name && !(props.picking && pointerOnPage.value))
const label = computed(() => props.instance ? props.name : props.part && partLabel(props.part))

function collect() {
  collectedAt = performance.now()
  if (!(props.part || props.instance) || !props.theme || !props.name) {
    elements = []
    return
  }
  const areas = Array.from(document.querySelectorAll(AREA_SELECTOR)) as unknown as PickElement[]
  if (props.instance) {
    const target = copyTarget(areas, { name: props.name, theme: props.theme, preview: props.preview })
    elements = target ? [target.element as unknown as Element] : []
    return
  }
  elements = highlightElements(areas, { name: props.name, part: props.part!, theme: props.theme, preview: props.preview }) as unknown as Element[]
}

function sameRect(a: OutlineRect | undefined, b: OutlineRect) {
  return a?.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height
}

// Runs every frame while a highlight shows: parts move with scroll, resize and the splitter; re-renders replace them
function measure() {
  if (performance.now() - collectedAt > COLLECT_INTERVAL || elements.some(element => !element.isConnected)) {
    collect()
  }
  const next = elements.map(element => element.getBoundingClientRect()).filter(rect => rect.width || rect.height)
  if (next.length !== rects.value.length || next.some((rect, index) => !sameRect(rects.value[index], rect))) {
    rects.value = next
  }
}

const { pause, resume } = useRafFn(measure, { immediate: false })

watch([active, () => props.part, () => props.instance, () => props.theme, () => props.preview], () => {
  if (active.value) {
    collect()
    measure()
    resume()
  } else {
    pause()
    elements = []
    rects.value = []
  }
}, { immediate: true })

useEventListener(window, 'pointermove', (event: PointerEvent) => {
  pointerOnPage.value = event.target instanceof Element && !!event.target.closest(AREA_SELECTOR)
}, { capture: true, passive: true })
useEventListener(document.documentElement, 'pointerleave', () => {
  pointerOnPage.value = false
}, { passive: true })

const tagIndex = computed(() => firstRectIndex(rects.value, document.documentElement.dir === 'rtl'))
</script>

<template>
  <Teleport to="body">
    <PartOutline
      v-for="(rect, index) in rects"
      :key="index"
      data-part-highlight
      :rect="rect"
      :label="index === tagIndex ? label : undefined"
    />
  </Teleport>
</template>
