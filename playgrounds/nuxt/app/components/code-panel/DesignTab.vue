<script setup lang="ts">
import { useAppConfig } from '#imports'
import { useDesignTarget } from '../../composables/useDesignTarget'
import { useInspectedTheme } from '../../composables/useInspectedTheme'
import { provideThemeEdit, useThemeEdit } from '../../composables/useThemeEdit'
import type { ThemeEdit, ThemeEditRequest } from '../../composables/useThemeEdit'
import { createClassPreview, provideClassPopover } from '../../composables/useClassPopover'
import { useCopyElement } from '../../composables/useCopyElement'
import { usePlaygroundMatrix, usePreviewPageSync } from '../../composables/usePlaygroundMatrix'
import { usePreviewContent } from '../../composables/usePreviewContent'
import { contentCombo, contentToggles, findInstances, instancePropNames, replacedVariants } from '../../utils/preview-content'
import type { ContentToggle, WalkVNode } from '../../utils/preview-content'
import { pageCombo } from '../../utils/matrix-sync'
import { scopeChips } from '../../utils/class-preview'
import { createMerge, partLabel, previewCombo, resolvePart, summarizeParts, themeParts, themeVariantKeys } from '../../utils/theme-inspect'
import type { PreviewCombo } from '../../utils/theme-inspect'
import PartsList from './PartsList.vue'
import PreviewControls from './PreviewControls.vue'
import ClassList from './ClassList.vue'
import PartHighlight from './PartHighlight.vue'

const props = defineProps<{
  /** Theme file path from `/api/source`, empty when the page has no theme */
  path: string
  /** Theme file content as last loaded or saved */
  saved: string
  loading?: boolean
  saving?: boolean
}>()

const emit = defineEmits<{
  'open-code': [line?: number]
  'save': []
  'revert': []
}>()

const picking = defineModel<boolean>('picking', { default: false })
/** Selected part (theme slot); bind it to select a part from outside */
const part = defineModel<string>('part', { default: 'base' })
/** The combination the panel inspects; bind it to set the preview from outside, e.g. with `previewCombo(theme, instance.props)` */
const preview = defineModel<PreviewCombo>('preview', { default: () => ({}) })

const target = useDesignTarget()
// Provided by CodePanel over the Theme buffer
const themeEdit = useThemeEdit()
// Rows, source map, options and warnings follow the unsaved buffer; `path` tells when CodePanel holds this component's file
const { theme, map } = useInspectedTheme({
  target,
  buffer: () => themeEdit && props.path && props.path === target.value?.themePath ? themeEdit.buffer.value : undefined,
  saved: () => props.saved
})
const appConfig = useAppConfig() as { ui?: { colors?: Record<string, string>, tv?: { twMergeConfig?: Record<string, any> } } }
// The tailwind-merge config the components use (the module's `getDefaultConfig().tv` merged into app.config)
const merge = computed(() => createMerge(appConfig.ui?.tv?.twMergeConfig))

const matrix = usePlaygroundMatrix()

// A new component starts at its first part (Base) and the page's values (its defaults elsewhere); a reload of the same one keeps the selection
let loaded: string | undefined
watch(theme, (value) => {
  if (!value) {
    return
  }
  const sameComponent = loaded === target.value?.slug
  loaded = target.value?.slug
  if (!sameComponent || !themeParts(value).includes(part.value)) {
    part.value = themeParts(value)[0]!
  }
  preview.value = previewCombo(value, sameComponent ? preview.value : pageCombo(themeVariantKeys(value), matrix.value?.attrs))
})

const keys = computed(() => theme.value ? themeVariantKeys(theme.value) : [])
usePreviewPageSync({ theme, keys, preview })

// Content the Preview adds to the page's instances (icons, avatar, description…): one switch per prop the component has
const content = usePreviewContent()
const propNames = ref<string[]>([])

function scanProps() {
  const area = document.querySelector('[data-copy-element-area]') as (Element & { __vnode?: WalkVNode }) | null
  propNames.value = target.value ? instancePropNames(findInstances(area?.__vnode, target.value.name)) : []
  // A remounted tab (Code → Design) starts from the page's values: content still on keeps its variants on
  if (Object.keys(contentValues.value).length) {
    preview.value = contentCombo(toggles.value, contentValues.value, preview.value)
  }
}

const toggles = computed(() => contentToggles(propNames.value, keys.value))
const previewKeys = computed(() => {
  const replaced = replacedVariants(toggles.value)
  return keys.value.filter(key => !replaced.includes(key.key))
})
const contentValues = computed(() => content.name.value === target.value?.name ? content.values.value : {})

function setContent(toggle: ContentToggle, on: boolean) {
  if (!target.value) {
    return
  }
  content.set(target.value.name, toggle.key, on ? toggle.value : undefined)
  preview.value = contentCombo(toggles.value, content.values.value, preview.value)
}

watch([theme, matrix], () => nextTick(scanProps), { immediate: true })
const parts = computed(() => theme.value ? summarizeParts(theme.value, preview.value, merge.value) : [])
const rows = computed(() => theme.value ? resolvePart(theme.value, part.value, preview.value, merge.value) : [])

// For the class popover: Applies to chips, the colors of the Fill / Text lists, live preview on the page
const classPreview = createClassPreview({ theme, name: () => target.value?.name, merge })
provideClassPopover({
  chips: computed(() => scopeChips(keys.value, preview.value)),
  colors: computed(() => Object.keys(appConfig.ui?.colors ?? {})),
  preview: classPreview
})

// The page renders the saved theme: the applied but unsaved edits stay previewed on it until Save, Revert or a route change
const pinned = (edits: ThemeEditRequest[]) => edits.map(({ part, from, to, scope }) => ({ part, from, to, scope: scope as Record<string, string> }))
watch(() => themeEdit?.edits.value ?? [], edits => classPreview.pin(pinned(edits)), { immediate: true })
// An applied option stays on the page while the edit request runs, instead of flashing back to the saved class
if (themeEdit) {
  provideThemeEdit({
    ...themeEdit,
    applyEdit: async (edit) => {
      classPreview.pin(pinned([...themeEdit.edits.value, edit]))
      const result = await themeEdit.applyEdit(edit)
      if (!result) {
        classPreview.pin(pinned(themeEdit.edits.value))
      }
      return result
    }
  } satisfies ThemeEdit)
}

// The part a Parts item or a class row under the pointer (or keyboard focus) names: outlined on the page
const hoveredPart = ref<string>()
const focusedPart = ref<string>()
const highlighted = computed(() => hoveredPart.value ?? focusedPart.value)

function partAt(event: Event) {
  return event.target instanceof Element ? event.target.closest<HTMLElement>('[data-part]')?.dataset.part : undefined
}

function onPointerOver(event: PointerEvent) {
  hoveredPart.value = event.pointerType === 'touch' ? undefined : partAt(event)
}

function onFocusIn(event: FocusEvent) {
  focusedPart.value = event.target instanceof Element && event.target.matches(':focus-visible') ? partAt(event) : undefined
}

// "Copy element" copies the instance matching the Preview; pointer over (or keyboard focus on) the button outlines it
const copyElement = useCopyElement({ theme, name: () => target.value?.name, preview })
const copyHovered = ref(false)
const copyFocused = ref(false)

function onCopyFocus(event: FocusEvent) {
  copyFocused.value = event.target instanceof Element && event.target.matches(':focus-visible')
}

const count = computed(() => themeEdit?.count.value ?? 0)
const isEdited = (slot: string, cls: string) => themeEdit?.isEdited(slot, cls) ?? false
// Classes changed per part: a class edited twice counts once, also when the second edit starts from the first one's class
const changed = computed(() => {
  const classes: Record<string, Set<string>> = {}
  const origins = new Map<string, string>()
  for (const edit of themeEdit?.edits.value ?? []) {
    const origin = origins.get(`${edit.part} ${edit.from}`) ?? edit.from
    origins.set(`${edit.part} ${edit.to}`, origin)
    classes[edit.part] ??= new Set()
    classes[edit.part]!.add(origin)
  }
  return Object.fromEntries(Object.entries(classes).map(([part, set]) => [part, set.size]))
})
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
      <UTooltip text="Copy element">
        <UButton
          icon="i-lucide-copy"
          color="neutral"
          variant="ghost"
          size="xs"
          square
          aria-label="Copy element"
          :disabled="!copyElement.available.value"
          data-copy-element
          @click="copyElement.copy()"
          @pointerenter="copyHovered = $event.pointerType !== 'touch'"
          @pointerleave="copyHovered = false"
          @focus="onCopyFocus"
          @blur="copyFocused = false"
        />
      </UTooltip>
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

    <div
      v-if="theme"
      class="flex flex-1 flex-col overflow-y-auto"
      @pointerover="onPointerOver"
      @pointerleave="hoveredPart = undefined"
      @focusin="onFocusIn"
      @focusout="focusedPart = undefined"
    >
      <PartsList v-model="part" :parts="parts" :changed="changed" />
      <PreviewControls
        v-model="preview"
        :keys="previewKeys"
        :content="toggles"
        :content-values="contentValues"
        @update:content="setContent"
      />
      <ClassList
        :label="partLabel(part)"
        :rows="rows"
        :map="map"
        :theme="theme"
        :merge="merge"
        :edited="isEdited"
        @open-code="emit('open-code', $event)"
      />
    </div>

    <PartHighlight
      :part="copyHovered || copyFocused ? undefined : highlighted"
      :instance="copyHovered || copyFocused"
      :theme="theme"
      :name="target.name"
      :preview="preview"
      :picking="picking"
    />

    <div v-if="count" class="mt-auto flex items-center gap-2 px-4 py-3 border-t border-default">
      <span class="text-sm font-medium text-highlighted">{{ count }} {{ count === 1 ? 'change' : 'changes' }}</span>
      <UButton
        label="Revert"
        color="neutral"
        variant="ghost"
        size="sm"
        class="ms-auto"
        @click="emit('revert')"
      />
      <UButton
        label="Save"
        size="sm"
        :loading="saving"
        @click="emit('save')"
      >
        <template #trailing>
          <UKbd value="meta" size="sm" />
          <UKbd value="s" size="sm" />
        </template>
      </UButton>
    </div>
  </template>
</template>
