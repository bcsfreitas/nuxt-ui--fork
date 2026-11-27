<script setup lang="ts">
import { useDesignTarget } from '../../composables/useDesignTarget'
import PartsList from './PartsList.vue'
import PreviewControls from './PreviewControls.vue'
import ClassList from './ClassList.vue'

defineProps<{
  /** Theme file path from `/api/source`, empty when the page has no theme */
  path: string
  /** Theme file content as last loaded or saved */
  saved: string
  loading?: boolean
}>()

const emit = defineEmits<{
  'open-code': [line?: number]
}>()

/** Theme file buffer, shared with the Code tab's Theme file */
defineModel<string>('code', { required: true })
const picking = defineModel<boolean>('picking', { default: false })

const target = useDesignTarget()
</script>

<template>
  <div v-if="loading && !path" class="flex flex-1 items-center justify-center text-sm text-muted">
    Loading…
  </div>

  <UEmpty
    v-else-if="!target || !path"
    icon="i-lucide-palette"
    title="No theme"
    variant="naked"
    size="sm"
    class="flex-1"
  />

  <template v-else>
    <div class="flex items-center gap-2 px-4 py-2 border-b border-default">
      <span class="text-sm font-semibold text-highlighted">{{ target.name }}</span>
      <span class="min-w-0 truncate font-mono text-xs text-muted">{{ path }}</span>

      <UButton
        icon="i-lucide-mouse-pointer-2"
        :color="picking ? 'primary' : 'neutral'"
        :variant="picking ? 'soft' : 'ghost'"
        size="xs"
        square
        aria-label="Pick a part on the page"
        :aria-pressed="picking"
        class="ms-auto"
        @click="picking = !picking"
      />
      <UButton
        label="Open in Code"
        trailing-icon="i-lucide-chevron-right"
        color="neutral"
        variant="link"
        size="xs"
        class="shrink-0"
        @click="emit('open-code')"
      />
    </div>

    <div class="flex flex-1 flex-col overflow-y-auto">
      <PartsList :target="target" />
      <PreviewControls :target="target" />
      <ClassList :target="target" />
    </div>
  </template>
</template>
