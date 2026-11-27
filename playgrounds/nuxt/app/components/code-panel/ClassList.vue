<script setup lang="ts">
import { createReusableTemplate } from '@vueuse/core'
import { findSourceClass, sortClassRows, variesFor } from '../../utils/theme-inspect'
import type { ClassRow as ThemeRow, InspectableTheme, MergeClasses } from '../../utils/theme-inspect'
import { lockedHint } from '../../utils/locked-class'
import type { ScopeSourceMap } from '../../utils/wont-change'
import ClassRow from './ClassRow.vue'
import WontChange from './WontChange.vue'

const props = defineProps<{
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

const [DefineRow, ReuseRow] = createReusableTemplate<{ row: ThemeRow }>()

// Rows by label (Fill first); Other rows wait under More
const sorted = computed(() => sortClassRows(props.rows))
const named = computed(() => sorted.value.filter(row => row.label !== 'Other'))
const other = computed(() => sorted.value.filter(row => row.label === 'Other'))
const moreOpen = ref(false)

// A class a `.map()` placeholder writes (`bg-${color}`): editable for a chosen scope, as a new literal compound
function mapped(row: ThemeRow) {
  const cls = props.map ? findSourceClass(props.map, row) : undefined
  return cls?.kind === 'locked' && cls.helper === null
}
</script>

<template>
  <DefineRow v-slot="{ row }">
    <ClassRow
      :row="row"
      :source-class="map ? findSourceClass(map, row) : undefined"
      :edited="edited?.(row.part, row.class)"
      :lock="mapped(row) ? undefined : map ? lockedHint(map, findSourceClass(map, row)) : undefined"
      :require-scope="mapped(row)"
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
  </DefineRow>

  <section class="flex flex-col px-4 py-3" aria-label="Classes">
    <h3 class="mb-1 flex items-baseline gap-1.5 text-sm font-semibold text-highlighted">
      Classes
      <span class="text-xs font-normal text-muted">{{ label }}</span>
    </h3>

    <ReuseRow v-for="row in named" :key="`${row.source} ${row.class}`" :row="row" />

    <UCollapsible v-if="other.length" v-model:open="moreOpen" class="flex flex-col">
      <UButton
        :label="`More · ${other.length}`"
        color="neutral"
        variant="ghost"
        size="sm"
        trailing-icon="i-lucide-chevron-down"
        class="-ms-2.5 mt-1 self-start"
        :ui="{ trailingIcon: 'transition-transform group-data-[state=open]:rotate-180' }"
        data-more
      />

      <template #content>
        <ReuseRow v-for="row in other" :key="`${row.source} ${row.class}`" :row="row" />
      </template>
    </UCollapsible>

    <p v-if="!rows.length" class="py-2 text-sm text-muted">
      None
    </p>
  </section>
</template>
