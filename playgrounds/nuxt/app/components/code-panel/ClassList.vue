<script setup lang="ts">
import { findSourceClass, variesFor } from '../../utils/theme-inspect'
import type { ClassRow as ThemeRow, InspectableTheme, MergeClasses } from '../../utils/theme-inspect'
import { lockedHint } from '../../utils/locked-class'
import type { ScopeSourceMap } from '../../utils/wont-change'
import ClassRow from './ClassRow.vue'
import WontChange from './WontChange.vue'

defineProps<{
  /** Human name of the selected part */
  label: string
  rows: ThemeRow[]
  /** `GET /api/theme-map` of the saved theme, when loaded */
  map?: ScopeSourceMap
  /** The evaluated theme the rows come from: drives `varies` and the won't-change warning */
  theme?: InspectableTheme
  /** The components' tailwind-merge */
  merge?: MergeClasses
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
      <span class="text-xs font-normal text-muted">{{ label }}</span>
    </h3>

    <ClassRow
      v-for="row in rows"
      :key="`${row.source} ${row.class}`"
      :row="row"
      :source-class="map ? findSourceClass(map, row) : undefined"
      :edited="edited?.(row.part, row.class)"
      :lock="map ? lockedHint(map, findSourceClass(map, row)) : undefined"
      @open-code="emit('open-code', $event)"
    >
      <template v-if="theme && variesFor(theme, row.part, row, merge)" #badge>
        <UBadge label="varies" color="neutral" variant="subtle" size="sm" class="shrink-0" />
      </template>

      <template v-if="theme" #warning="{ scope, to, apply }">
        <WontChange
          :theme="theme"
          :row="row"
          :map="map"
          :scope="scope"
          :to="to"
          :apply="apply"
          @open-code="emit('open-code', $event)"
        />
      </template>
    </ClassRow>

    <p v-if="!rows.length" class="py-2 text-sm text-muted">
      None
    </p>
  </section>
</template>
