<script setup lang="ts">
import { computed, onScopeDispose, ref, shallowRef, watch, watchEffect } from 'vue'
import { useRafFn } from '@vueuse/core'
import { useRoute } from '#imports'
import { useCodePanel } from '../../composables/useCodePanel'
import { useCopyElement } from '../../composables/useCopyElement'
import { useCopyHighlight, useDesignPreview } from '../../composables/useDesignShared'
import { useDesignTarget } from '../../composables/useDesignTarget'
import { useInspectedTheme } from '../../composables/useInspectedTheme'
import PartHighlight from './PartHighlight.vue'
import PartOutline from './PartOutline.vue'
import type { OutlineRect } from './PartOutline.vue'

// Copies for Paper the page instance matching the Design tab's Preview, or on the home the tile open in the code panel; pointer over (or keyboard focus on) the button outlines it
const route = useRoute()
const isHome = computed(() => route.path === '/')
const target = useDesignTarget()
const { theme } = useInspectedTheme({ target, buffer: () => undefined, saved: () => '' })
const preview = useDesignPreview()
const highlight = useCopyHighlight()
const { homeFile } = useCodePanel()

// `PlaygroundTransferFunds.vue` is the tile `transfer-funds`, named "Transfer funds" in Paper
const tile = computed(() => {
  const match = homeFile.value.match(/^Playground([A-Za-z]+)\.vue$/)
  if (!match || match[1] === 'Wall') {
    return undefined
  }
  const words = match[1]!.split(/(?=[A-Z])/).map(word => word.toLowerCase())
  return { slug: words.join('-'), name: words.join(' ').replace(/^./, char => char.toUpperCase()) }
})

function tileElement() {
  if (!isHome.value || !tile.value) {
    return undefined
  }
  const element = document.querySelector(`[data-tile="${tile.value.slug}"] > [data-slot="root"]`) as HTMLElement | null
  return element ? { element, name: tile.value.name } : undefined
}

const copyElement = useCopyElement({
  theme,
  name: () => target.value?.name,
  preview,
  element: () => isHome.value ? tileElement() : undefined
})
// The home has no Design target: without a tile open in the panel there is nothing to copy
const available = computed(() => copyElement.available.value && (!isHome.value || !!tile.value))
const tooltip = computed(() => isHome.value && !tile.value ? 'Open a tile\'s code to copy it' : 'Copy element')

const hovered = ref(false)
const focused = ref(false)

watchEffect(() => {
  highlight.value = hovered.value || focused.value
})
onScopeDispose(() => {
  highlight.value = false
})

function onFocus(event: FocusEvent) {
  focused.value = event.target instanceof Element && event.target.matches(':focus-visible')
}

// Home outline: follows the tile every frame, like the Design tab's highlight
const tileRect = shallowRef<OutlineRect>()
const { pause, resume } = useRafFn(() => {
  tileRect.value = tileElement()?.element.getBoundingClientRect()
}, { immediate: false })

watch(() => isHome.value && highlight.value, (on) => {
  if (on) {
    resume()
  } else {
    pause()
    tileRect.value = undefined
  }
}, { immediate: true })
</script>

<template>
  <UTooltip :text="tooltip">
    <UButton
      icon="i-lucide-copy"
      color="neutral"
      variant="ghost"
      size="xs"
      aria-label="Copy element"
      :disabled="!available"
      data-copy-element
      @click="copyElement.copy()"
      @pointerenter="hovered = $event.pointerType !== 'touch'"
      @pointerleave="hovered = false"
      @focus="onFocus"
      @blur="focused = false"
    />
  </UTooltip>

  <PartHighlight
    v-if="target"
    :instance="highlight"
    :theme="theme"
    :name="target.name"
    :preview="preview"
  />

  <Teleport v-if="tileRect" to="body">
    <PartOutline :rect="tileRect" :label="tile?.name" />
  </Teleport>
</template>
