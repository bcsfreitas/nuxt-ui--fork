<script setup lang="ts">
const colors = ['primary', 'secondary', 'success', 'info', 'warning', 'error', 'neutral'] as const
const variants = ['solid', 'candy', 'flow'] as const
</script>

<template>
  <div class="flex flex-col gap-4 p-10">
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
