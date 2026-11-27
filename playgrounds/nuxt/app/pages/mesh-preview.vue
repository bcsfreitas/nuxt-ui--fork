<script setup lang="ts">
const colors = ['primary', 'secondary', 'success', 'info', 'warning', 'error', 'neutral'] as const
const variants = ['solid', 'candy', 'drift'] as const

// Endless Studios palette (apps/studio-new main.css), scoped to this page so the rest of the playground keeps its theme
const studioColors = {
  '--ui-primary': '#ff6900',
  '--ui-secondary': '#6556f0',
  '--ui-success': '#55852e',
  '--ui-info': '#0084d1',
  '--ui-warning': '#e07100',
  '--ui-error': '#de1b41',
  '--ui-color-neutral-700': '#314158'
}
</script>

<template>
  <div class="flex flex-col gap-4 p-10" :style="studioColors">
    <div class="grid grid-cols-[6rem_repeat(3,minmax(0,1fr))] gap-4 text-sm text-muted">
      <span />
      <span v-for="v in variants" :key="v">{{ v === 'solid' ? 'solid (today)' : v }}</span>
    </div>
    <div v-for="c in colors" :key="c" class="grid grid-cols-[6rem_repeat(3,minmax(0,1fr))] items-center gap-4">
      <span class="text-sm text-muted">{{ c }}</span>
      <div v-for="v in variants" :key="v" class="flex items-center gap-2">
        <UButton :variant="v" :color="c" size="lg" label="Ask AI" />
        <UButton :variant="v" :color="c" size="md" icon="i-lucide-sparkles" label="Ask AI" />
        <UButton :variant="v" :color="c" size="md" label="Disabled" disabled />
      </div>
    </div>
  </div>
</template>
