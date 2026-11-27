<script setup lang="ts">
import type { SelectItem, TabsItem } from '@nuxt/ui'
import { partLabel, sortVariantKeys } from '../../utils/theme-inspect'
import type { PreviewCombo, VariantKey, VariantValue } from '../../utils/theme-inspect'

const props = defineProps<{
  keys: VariantKey[]
}>()

const preview = defineModel<PreviewCombo>({ required: true })

const id = useId()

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
</script>

<template>
  <section class="flex flex-col gap-2 px-4 py-3 border-b border-default" aria-label="Preview">
    <h3 class="mb-1 text-sm font-semibold text-highlighted">
      Preview
    </h3>

    <div
      v-for="control in controls"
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
  </section>
</template>
