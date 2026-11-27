<script setup lang="ts">
import type { ClassRow, SourceMapLike } from '../../utils/theme-inspect'

defineProps<{
  row: ClassRow
  /** The class in the theme file, from `findSourceClass`; `kind: 'locked'` when a helper produces it */
  sourceClass?: SourceMapLike['layers'][number]['classes'][number]
  /** Changed by an unsaved edit */
  edited?: boolean
}>()

defineSlots<{
  /** After the class, e.g. a `varies` badge */
  badge?: () => any
}>()
</script>

<template>
  <div
    class="flex min-h-9 items-center gap-3 border-b border-default py-1.5 last:border-b-0"
    :data-source="row.source"
    :data-kind="sourceClass?.kind"
  >
    <span class="w-20 shrink-0 text-sm text-muted">{{ row.label }}</span>
    <span class="min-w-0 flex-1 break-all font-mono text-xs text-highlighted">{{ row.class }}</span>
    <slot name="badge" />
    <span v-if="edited" class="size-1.5 shrink-0 rounded-full bg-warning" aria-label="Unsaved change" />
  </div>
</template>
