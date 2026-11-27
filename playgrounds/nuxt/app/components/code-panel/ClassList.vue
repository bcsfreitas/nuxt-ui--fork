<script setup lang="ts">
import { findSourceClass } from '../../utils/theme-inspect'
import type { ClassRow as ThemeRow, SourceMapLike } from '../../utils/theme-inspect'
import { lockedHint } from '../../utils/locked-class'
import ClassRow from './ClassRow.vue'

defineProps<{
  /** Human name of the selected part */
  label: string
  rows: ThemeRow[]
  /** `GET /api/theme-map` of the saved theme, when loaded */
  map?: SourceMapLike
  /** Whether an unsaved edit changed this class of this part */
  edited?: (part: string, cls: string) => boolean
}>()

const emit = defineEmits<{
  'open-code': [line: number]
}>()
</script>

<template>
  <section class="flex flex-col px-4 py-3" aria-label="Classes">
    <h3 class="mb-1 flex items-baseline gap-1.5 text-sm font-semibold text-highlighted">
      Classes
      <span class="text-xs font-normal text-dimmed">{{ label }}</span>
    </h3>

    <ClassRow
      v-for="row in rows"
      :key="`${row.source} ${row.class}`"
      :row="row"
      :source-class="map ? findSourceClass(map, row) : undefined"
      :edited="edited?.(row.part, row.class)"
      :lock="map ? lockedHint(map, findSourceClass(map, row)) : undefined"
      @open-code="emit('open-code', $event)"
    />

    <p v-if="!rows.length" class="py-2 text-sm text-dimmed">
      None
    </p>
  </section>
</template>
