<script setup lang="ts">
import { useThemeEdit } from '../../composables/useThemeEdit'
import type { EditScope } from '../../utils/class-preview'
import type { ClassRow, InspectableTheme } from '../../utils/theme-inspect'
import { wontChange, wontChangeText } from '../../utils/wont-change'
import type { ScopeSourceMap } from '../../utils/wont-change'

const props = defineProps<{
  theme: InspectableTheme
  row: ClassRow
  map?: ScopeSourceMap
  /** "Applies to" of the popover */
  scope: EditScope
  /** The highlighted class */
  to?: string
  apply: (to: string, replaceToo?: boolean) => Promise<void>
}>()

const emit = defineEmits<{
  'open-code': [line: number]
}>()

const themeEdit = useThemeEdit()

// The class stays the last one highlighted while the pointer moves from the list to Replace too
const last = ref(props.to)
watch(() => props.to, (value) => {
  if (value) {
    last.value = value
  }
})
const to = computed(() => last.value ?? props.row.class)

// Rules an unsaved Replace too already rewrote to this class
const done = computed(() => (themeEdit?.edits.value ?? [])
  .filter(edit => edit.replaceToo && edit.part === props.row.part && edit.to === to.value)
  .flatMap(edit => edit.rewritten))

const result = computed(() => wontChange(props.theme, { part: props.row.part, from: props.row.class, source: props.row.source, to: to.value, scope: props.scope }, { map: props.map, done: done.value }))

// Without Replace too, the warning still leads somewhere: the first locked rule in the file, else the first rule
const jump = computed(() => {
  if (result.value.replaceable) {
    return
  }
  const classes = result.value.rules.map(rule => props.map?.layers
    .find(layer => layer.source === rule.source && layer.part === rule.part)
    ?.classes.find(cls => cls.class === rule.class))
  const target = classes.find(cls => cls?.kind === 'locked') ?? classes.find(Boolean)
  return target && { line: target.line, locked: target.kind === 'locked' }
})

const replacing = ref(false)

async function replaceToo() {
  replacing.value = true
  try {
    await props.apply(to.value, true)
  } finally {
    replacing.value = false
  }
}
</script>

<template>
  <div
    v-if="result.labels.length"
    class="flex items-center gap-2 rounded-md bg-warning/10 px-2 py-1.5 text-xs text-highlighted ring ring-inset ring-warning/25"
    data-wont-change
    :title="result.labels.join(', ')"
  >
    <UIcon name="i-lucide-triangle-alert" class="size-3.5 shrink-0 text-warning" />
    <span class="min-w-0 flex-1">{{ wontChangeText(result.labels) }}</span>
    <UButton
      v-if="result.replaceable"
      label="Replace too"
      color="neutral"
      variant="link"
      size="xs"
      class="shrink-0 p-0 font-semibold text-highlighted"
      :loading="replacing"
      @click="replaceToo"
    />
    <UButton
      v-else-if="jump"
      label="Open in Code"
      :icon="jump.locked ? 'i-lucide-lock' : undefined"
      color="neutral"
      variant="link"
      size="xs"
      class="shrink-0 p-0 font-semibold text-highlighted"
      @click="emit('open-code', jump.line)"
    />
  </div>
</template>
