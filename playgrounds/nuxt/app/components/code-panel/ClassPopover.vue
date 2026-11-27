<script setup lang="ts">
import type { CommandPaletteGroup, CommandPaletteItem } from '@nuxt/ui'
import { useClassPopover } from '../../composables/useClassPopover'
import { useThemeEdit } from '../../composables/useThemeEdit'
import { classOptions, filterClassOptions } from '../../utils/class-options'
import type { ClassOption } from '../../utils/class-options'
import { scopeOf } from '../../utils/class-preview'
import type { EditScope } from '../../utils/class-preview'
import { isPlainUtility } from '../../utils/theme-inspect'
import type { ClassRow } from '../../utils/theme-inspect'

interface OptionItem extends CommandPaletteItem {
  label: string
}

const props = defineProps<{
  row: ClassRow
  /** The edit needs at least one Applies to chip: the popover opens with the preview's chips on */
  requireScope?: boolean
}>()

defineSlots<{
  /** The trigger: the class row */
  default: () => any
  /** Below the chips, e.g. "won't change" with Replace too; `apply` takes the class and the edit's `replaceToo` */
  warning?: (props: { scope: EditScope, to: string | undefined, apply: (to: string, replaceToo?: boolean) => Promise<void> }) => any
}>()

const open = ref(false)
const query = ref('')
const selected = ref<string[]>([])
/** The highlighted class, previewed while the pointer is on the list or the keyboard moves in it */
const highlighted = ref<string>()
const previewing = ref(false)
const skipped = ref<string[]>([])

const context = useClassPopover()
const themeEdit = useThemeEdit()

const chips = computed(() => context?.chips.value ?? [])
const scope = computed(() => scopeOf(chips.value, selected.value))
const missingScope = computed(() => props.requireScope && !Object.keys(scope.value).length)
// A custom property or a conditional class gets no list: a plain option would drop its condition
const listLabel = computed(() => isPlainUtility(props.row.class) ? props.row.label : 'Other')
const options = computed(() => classOptions(listLabel.value, props.row.class, { colors: context?.colors.value ?? [] }))
const swatch = computed(() => ['Radius', 'Fill', 'Text'].includes(listLabel.value) ? listLabel.value : undefined)

// The row's class as the page renders it: a class built on variables (`rounded-[var(--x)]`) has no value outside the component
const rendered = ref<{ radius: string, fill: string, text: string }>()

function readRendered() {
  const element = [...document.querySelectorAll(`[data-copy-element-area] [data-slot="${CSS.escape(props.row.part)}"]`)]
    .find(element => element.classList.contains(props.row.class))
  if (!element) {
    rendered.value = undefined
    return
  }
  const style = getComputedStyle(element)
  rendered.value = { radius: style.borderTopLeftRadius, fill: style.backgroundColor, text: style.color }
}

function currentStyle(cls: string) {
  if (cls !== props.row.class || !rendered.value) {
    return
  }
  return swatch.value === 'Radius' ? { borderRadius: rendered.value.radius } : swatch.value === 'Fill' ? { backgroundColor: rendered.value.fill } : { color: rendered.value.text }
}

function valueOf(cls: string) {
  if (cls === props.row.class && swatch.value === 'Radius' && rendered.value) {
    return `${Math.round(Number.parseFloat(rendered.value.radius))}px`
  }
  return optionOf(cls)?.value
}

// A variable, not a literal: the input forwards `aria-label` to the field, which `InputProps` does not list
const searchInput = { 'variant': 'none' as const, 'aria-label': 'Search classes' }

const visible = computed(() => filterClassOptions(options.value, query.value))
const optionOf = (cls: string): ClassOption | undefined => visible.value.find(option => option.class === cls)
const groups = computed<CommandPaletteGroup<OptionItem>[]>(() => [{
  id: 'classes',
  ignoreFilter: true,
  items: visible.value.map(option => ({ label: option.class, disabled: missingScope.value && option.class !== props.row.class, onSelect: () => apply(option.class) }))
}])

function toggle(key: string) {
  selected.value = selected.value.includes(key) ? selected.value.filter(item => item !== key) : [...selected.value, key]
}

function onHighlight(payload: { value: unknown } | undefined) {
  highlighted.value = typeof payload?.value === 'string' ? payload.value : undefined
  previewing.value = true
}

async function apply(to: string, replaceToo?: boolean) {
  context?.preview.clear()
  if (to === props.row.class && !replaceToo) {
    open.value = false
    return
  }
  if (missingScope.value) {
    return
  }
  const result = await themeEdit?.applyEdit({ part: props.row.part, from: props.row.class, to, scope: scope.value, replaceToo, source: props.row.source })
  if (!result) {
    return
  }
  skipped.value = result.skipped
  if (!result.skipped.length) {
    open.value = false
  }
}

// The preview follows the highlighted class, the chips and the pointer; it stops when the popover closes
watch([open, previewing, highlighted, scope], () => {
  if (!open.value || !previewing.value || !highlighted.value || missingScope.value) {
    context?.preview.clear()
    return
  }
  context?.preview.show({ part: props.row.part, from: props.row.class, to: highlighted.value, scope: scope.value })
})

watch(open, (value) => {
  query.value = ''
  skipped.value = []
  previewing.value = false
  if (value && props.requireScope) {
    selected.value = chips.value.map(chip => chip.key)
  }
  if (value && swatch.value) {
    readRendered()
    context?.preview.prepare(options.value.map(option => option.class))
  }
})

onBeforeUnmount(() => context?.preview.clear())
</script>

<template>
  <UPopover v-model:open="open" :content="{ side: 'bottom', align: 'start', sideOffset: 4 }" :ui="{ content: 'w-80' }">
    <slot />

    <template #content>
      <div @pointerenter="previewing = true" @pointerleave="previewing = false">
        <UCommandPalette
          v-model:search-term="query"
          :groups="groups"
          :model-value="row.class"
          value-key="label"
          :fuse="{ resultLimit: 100 }"
          placeholder="Search or type a class…"
          :input="searchInput"
          size="sm"
          :ui="{ content: 'max-h-64 [scrollbar-width:thin]', item: 'py-1', itemLabel: 'font-mono text-xs' }"
          @highlight="onHighlight"
        >
          <template v-if="swatch" #item-leading="{ item }">
            <span
              v-if="swatch === 'Radius'"
              class="h-3 w-5 shrink-0 bg-primary"
              :class="item.label"
              :style="currentStyle(item.label)"
            />
            <span
              v-else-if="swatch === 'Fill'"
              class="h-3 w-5 shrink-0 rounded-sm ring ring-default"
              :class="item.label"
              :style="currentStyle(item.label)"
            />
            <span
              v-else
              class="w-5 shrink-0 rounded-sm text-center text-xs font-semibold"
              :class="[item.label === 'text-inverted' ? 'bg-inverted' : 'bg-elevated', item.label]"
              :style="currentStyle(item.label)"
            >Aa</span>
          </template>

          <template #item-trailing="{ item }">
            <span v-if="optionOf(item.label)?.typed" class="text-xs text-muted">Custom</span>
            <span v-else-if="valueOf(item.label)" class="text-xs text-muted">{{ valueOf(item.label) }}</span>
          </template>

          <template #footer>
            <div class="flex flex-col gap-2">
              <span class="text-xs text-muted">Applies to</span>
              <div class="flex flex-wrap gap-1.5">
                <UButton
                  v-for="chip in chips"
                  :key="chip.key"
                  :icon="selected.includes(chip.key) ? 'i-lucide-check' : 'i-lucide-plus'"
                  color="neutral"
                  :variant="selected.includes(chip.key) ? 'solid' : 'outline'"
                  :aria-pressed="selected.includes(chip.key)"
                  :aria-label="chip.label"
                  :data-scope-key="chip.key"
                  size="xs"
                  class="rounded-full"
                  @click="toggle(chip.key)"
                >
                  <UChip
                    v-if="chip.key === 'color'"
                    standalone
                    inset
                    :color="(chip.value as any)"
                    size="md"
                  />
                  {{ chip.key === 'size' ? chip.value.toUpperCase() : chip.label }}
                </UButton>
              </div>

              <p v-if="missingScope" class="text-xs text-muted" data-pick-scope>
                Pick a scope
              </p>

              <slot
                name="warning"
                :scope="scope"
                :to="highlighted"
                :apply="apply"
              />

              <p v-if="skipped.length" class="text-xs text-warning">
                Skipped {{ skipped.join(', ') }}
              </p>
            </div>
          </template>
        </UCommandPalette>
      </div>
    </template>
  </UPopover>
</template>
