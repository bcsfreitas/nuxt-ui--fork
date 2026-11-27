<script setup lang="ts">
import type { PartSummary } from '../../utils/theme-inspect'

defineProps<{
  parts: PartSummary[]
  /** Unsaved edits per part */
  changed?: Record<string, number>
}>()

const part = defineModel<string>({ required: true })
</script>

<template>
  <section class="flex flex-col gap-1 px-4 py-3 border-b border-default" aria-label="Parts">
    <h3 class="mb-1 text-sm font-semibold text-highlighted">
      Parts
    </h3>

    <UButton
      v-for="item in parts"
      :key="item.part"
      color="neutral"
      :variant="item.part === part ? 'outline' : 'ghost'"
      :aria-pressed="item.part === part"
      :data-part="item.part"
      block
      class="justify-between font-normal"
      :class="item.part === part ? 'text-highlighted' : 'text-default'"
      @click="part = item.part"
    >
      <span class="truncate">{{ item.label }}</span>
      <span class="shrink-0 text-xs text-muted">{{ item.count }} {{ item.count === 1 ? 'class' : 'classes' }}<template v-if="changed?.[item.part]"> · {{ changed[item.part] }} changed</template></span>
    </UButton>
  </section>
</template>
