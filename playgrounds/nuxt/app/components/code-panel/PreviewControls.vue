<script setup lang="ts">
import type { SelectItem, TabsItem } from '@nuxt/ui'
import { useCookieRef } from '../../composables/useCookieRef'
import { partLabel, sortVariantKeys } from '../../utils/theme-inspect'
import type { PreviewCombo, VariantKey, VariantValue } from '../../utils/theme-inspect'
import type { ContentToggle } from '../../utils/preview-content'

const props = withDefaults(defineProps<{
  keys: VariantKey[]
  /** Content the Preview adds to the page's instances (Leading icon, Description…) */
  content?: ContentToggle[]
  /** The content props that are on, by key */
  contentValues?: Record<string, unknown>
}>(), {
  content: () => [],
  contentValues: () => ({})
})

const emit = defineEmits<{
  'update:content': [toggle: ContentToggle, on: boolean]
}>()

const preview = defineModel<PreviewCombo>({ required: true })

const id = useId()
const open = useCookieRef('design-preview-open', true)

// Option id for a key left unset (no default): the component gets no class from it
const UNSET = '__unset'

// Static classes, so Tailwind generates them
const dots: Record<string, string> = {
  primary: 'bg-primary',
  secondary: 'bg-secondary',
  success: 'bg-success',
  info: 'bg-info',
  warning: 'bg-warning',
  error: 'bg-error',
  neutral: 'bg-inverted'
}

const SIZE = /^(?:\d*x*s|sm|md|lg|\d*x*l)$/

function valueLabel(value: string) {
  return SIZE.test(value) ? value.toUpperCase() : partLabel(value)
}

interface Control {
  key: string
  label: string
  boolean: boolean
  kind: 'segmented' | 'select'
  dot: boolean
  items: Array<{ label: string, value: string }>
}

const controls = computed<Control[]>(() => sortVariantKeys(props.keys).map(({ key, values, boolean, default: fallback }) => {
  const items = boolean
    ? [{ label: 'Off', value: 'false' }, { label: 'On', value: 'true' }]
    : [...(fallback === undefined ? [{ label: 'None', value: UNSET }] : []), ...values.map(value => ({ label: valueLabel(value), value }))]
  return {
    key,
    label: partLabel(key),
    boolean,
    kind: boolean || items.length <= 5 ? 'segmented' : 'select',
    dot: key === 'color',
    items
  }
}))

function idOf(control: Control) {
  const value = preview.value[control.key]
  return value === undefined ? (control.boolean ? 'false' : UNSET) : String(value)
}

function set(control: Control, id: string | number) {
  const value: VariantValue | undefined = id === UNSET ? undefined : control.boolean ? id === 'true' : String(id)
  preview.value = { ...preview.value, [control.key]: value }
}

function dotOf(value: unknown) {
  return typeof value === 'string' ? dots[value] : undefined
}

function selectItems(control: Control): SelectItem[] {
  return control.items.map(item => control.dot && dots[item.value] ? { ...item, chip: { color: item.value as 'primary' } } : item)
}

function tabItems(control: Control): TabsItem[] {
  return control.items
}

const choices = computed(() => controls.value.filter(control => !control.boolean))
const switches = computed(() => controls.value.filter(control => control.boolean))

// The closed header: Size · Variant · Color, the other values set, then the switches that are on
const summary = computed(() => {
  const order = ['size', 'variant', 'color']
  const values = [...choices.value]
    .sort((a, b) => (order.includes(a.key) ? order.indexOf(a.key) : order.length) - (order.includes(b.key) ? order.indexOf(b.key) : order.length))
    .flatMap(control => control.items.find(item => item.value === idOf(control) && item.value !== UNSET)?.label ?? [])
  const content = props.content.filter(toggle => toggle.key in props.contentValues).map(toggle => toggle.label)
  return [...values, ...content, ...switches.value.filter(control => preview.value[control.key] === true).map(control => control.label)].join(' · ')
})
</script>

<template>
  <section class="flex flex-col border-b border-default" aria-label="Preview">
    <h3 class="flex">
      <UButton
        color="neutral"
        variant="ghost"
        block
        :aria-expanded="open"
        trailing-icon="i-lucide-chevron-down"
        class="justify-start gap-2 rounded-none px-4 py-3 text-sm font-semibold text-highlighted"
        :ui="{ trailingIcon: ['ms-auto transition-transform', open && 'rotate-180'] }"
        data-preview-toggle
        @click="open = !open"
      >
        Preview
        <span v-if="!open" class="min-w-0 truncate text-xs font-normal text-muted">{{ summary }}</span>
      </UButton>
    </h3>

    <UCollapsible v-model:open="open" :ui="{ content: 'flex flex-col gap-2 px-4 pb-3' }">
      <template #content>
        <div
          v-for="control in choices"
          :key="control.key"
          class="flex items-center gap-3"
          role="group"
          :aria-labelledby="`${id}-${control.key}`"
          :data-preview-key="control.key"
        >
          <span :id="`${id}-${control.key}`" class="w-20 shrink-0 truncate text-sm text-muted">{{ control.label }}</span>

          <UTabs
            v-if="control.kind === 'segmented'"
            :model-value="idOf(control)"
            :items="tabItems(control)"
            :content="false"
            :aria-label="control.label"
            color="neutral"
            size="xs"
            :ui="{ trigger: 'data-[state=inactive]:text-toned' }"
            class="min-w-0 flex-1"
            @update:model-value="set(control, $event)"
          />

          <USelect
            v-else
            :model-value="idOf(control)"
            :items="selectItems(control)"
            :aria-label="control.label"
            size="sm"
            class="min-w-0 flex-1"
            @update:model-value="set(control, $event as string)"
          >
            <template v-if="control.dot && dotOf(preview[control.key])" #leading>
              <span class="size-2 rounded-full" :class="dotOf(preview[control.key])" />
            </template>
          </USelect>
        </div>

        <div v-if="switches.length || content.length" class="mt-1 grid grid-cols-2 gap-x-4 gap-y-2">
          <USwitch
            v-for="toggle in content"
            :key="toggle.key"
            :model-value="toggle.key in contentValues"
            :label="toggle.label"
            size="sm"
            :data-preview-content="toggle.key"
            :ui="{ label: 'font-normal text-muted' }"
            @update:model-value="emit('update:content', toggle, $event)"
          />
          <USwitch
            v-for="control in switches"
            :key="control.key"
            :model-value="preview[control.key] === true"
            :label="control.label"
            size="sm"
            :data-preview-key="control.key"
            :ui="{ label: 'font-normal text-muted' }"
            @update:model-value="set(control, String($event))"
          />
        </div>
      </template>
    </UCollapsible>
  </section>
</template>
