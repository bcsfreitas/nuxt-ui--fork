<script setup lang="ts">
import type { ClassRow, SourceMapLike } from '../../utils/theme-inspect'
import type { LockedHint } from '../../utils/locked-class'
import type { EditScope } from '../../utils/class-preview'
import ClassPopover from './ClassPopover.vue'

const props = defineProps<{
  row: ClassRow
  /** The class in the theme file, from `findSourceClass`; `kind: 'locked'` when a helper produces it */
  sourceClass?: SourceMapLike['layers'][number]['classes'][number]
  /** Changed by an unsaved edit */
  edited?: boolean
  /** From `lockedHint`: set when the class is locked, i.e. not editable from the Design tab */
  lock?: LockedHint
  /** Editable only for a chosen scope (a `.map()` placeholder class) */
  requireScope?: boolean
}>()

const emit = defineEmits<{
  'open-code': [line: number]
}>()

defineSlots<{
  /** After the class, e.g. a `varies` badge */
  badge?: () => any
  /** Inside the popover, below the Applies to chips (see `ClassPopover`) */
  warning?: (props: { scope: EditScope, to: string | undefined, apply: (to: string, replaceToo?: boolean) => Promise<void> }) => any
}>()

const locked = computed(() => !!props.lock)
const hintId = useId()
// Line breaks fall between tokens: after `,` `_` `:`
const pieces = computed(() => props.row.class.split(/(?<=[,_:])/))

defineExpose({ locked })
</script>

<template>
  <UPopover
    v-if="lock"
    mode="hover"
    :open-delay="150"
    :close-delay="100"
    :content="{ side: 'left', align: 'center', sideOffset: 8 }"
    arrow
  >
    <button
      type="button"
      class="flex min-h-9 w-full items-center gap-3 border-b border-default py-1.5 text-start last:border-b-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-inverted"
      :data-source="row.source"
      :data-part="row.part"
      :data-kind="sourceClass?.kind"
      data-locked
      :aria-describedby="hintId"
      @click="emit('open-code', lock.line)"
      @keydown.enter.prevent="emit('open-code', lock.line)"
      @keydown.space.prevent="emit('open-code', lock.line)"
    >
      <span class="w-20 shrink-0 text-sm text-muted">{{ row.label }}</span>
      <span class="min-w-0 flex-1 wrap-break-word font-mono text-xs text-toned"><template v-for="(piece, index) in pieces" :key="index">{{ piece }}<wbr></template></span>
      <slot name="badge" />
      <span role="img" aria-label="Locked" class="flex size-3.5 shrink-0">
        <UIcon name="i-lucide-lock" class="size-3.5 text-dimmed" />
      </span>
      <span :id="hintId" class="sr-only">{{ lock.sharedWith.length ? `Shared with ${lock.sharedWith.join(', ')}. ` : '' }}Opens in Code</span>
    </button>

    <template #content>
      <div class="flex flex-col items-start gap-1 px-3 py-2">
        <span v-if="lock.sharedWith.length" class="text-xs text-muted">Shared with {{ lock.sharedWith.join(', ') }}</span>
        <UButton
          label="Open in Code"
          trailing-icon="i-lucide-chevron-right"
          color="neutral"
          variant="link"
          size="xs"
          class="px-0"
          @click="emit('open-code', lock.line)"
        />
      </div>
    </template>
  </UPopover>

  <ClassPopover v-else :row="row" :require-scope="requireScope">
    <button
      type="button"
      class="flex min-h-9 w-full items-center gap-3 border-b border-default py-1.5 text-start last:border-b-0 hover:bg-elevated/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-inverted data-[state=open]:bg-elevated/50"
      :data-source="row.source"
      :data-part="row.part"
      :data-kind="sourceClass?.kind"
    >
      <span class="w-20 shrink-0 text-sm text-muted">{{ row.label }}</span>
      <span class="min-w-0 flex-1 wrap-break-word font-mono text-xs" :class="edited ? 'font-semibold text-highlighted' : 'text-default'"><template v-for="(piece, index) in pieces" :key="index">{{ piece }}<wbr></template></span>
      <slot name="badge" />
      <span class="flex size-3.5 shrink-0 items-center justify-center">
        <template v-if="edited">
          <span class="size-1.5 rounded-full bg-warning" aria-hidden="true" />
          <span class="sr-only">Unsaved change</span>
        </template>
      </span>
    </button>

    <template v-if="$slots.warning" #warning="slotProps">
      <slot name="warning" v-bind="slotProps" />
    </template>
  </ClassPopover>
</template>
