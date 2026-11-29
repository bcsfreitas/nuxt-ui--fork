<script setup lang="ts">
export interface OutlineRect {
  top: number
  left: number
  right: number
  bottom: number
  width: number
  height: number
}

const props = defineProps<{
  /** Viewport rect of the element to outline (`getBoundingClientRect()`) */
  rect: OutlineRect
  /** Name tag shown above the outline (below when there is no room), at its start */
  label?: string
}>()

const TAG_HEIGHT = 24

const outlineStyle = computed(() => ({
  top: `${props.rect.top - 2}px`,
  left: `${props.rect.left - 2}px`,
  width: `${props.rect.width + 4}px`,
  height: `${props.rect.height + 4}px`
}))

const tagStyle = computed(() => {
  const above = props.rect.top - TAG_HEIGHT - 4 >= 0
  const rtl = document.documentElement.dir === 'rtl'
  return {
    top: above ? `${props.rect.top - 4}px` : `${props.rect.bottom + 4}px`,
    left: rtl ? `${props.rect.right + 2}px` : `${props.rect.left - 2}px`,
    transform: `translate(${rtl ? '-100%' : '0'}, ${above ? '-100%' : '0'})`
  }
})
</script>

<template>
  <div class="contents" data-part-outline>
    <div class="fixed z-50 pointer-events-none rounded-xs ring-2 ring-info" :style="outlineStyle" />
    <span
      v-if="label"
      class="fixed z-50 pointer-events-none rounded-sm bg-info px-1.5 py-0.5 text-xs font-medium text-inverted whitespace-nowrap"
      :style="tagStyle"
    >
      {{ label }}
    </span>
  </div>
</template>
