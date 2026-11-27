<script setup lang="ts">
import type { DesignTarget } from '../../utils/design-target'

defineProps<{
  target: DesignTarget
}>()
</script>

<template>
  <section class="flex flex-col gap-2 px-4 py-3 border-b border-default" aria-label="Parts">
    <h3 class="text-xs font-medium text-muted">
      Parts
    </h3>
  </section>
</template>
