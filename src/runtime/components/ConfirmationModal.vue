<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/ui/confirmation-modal'
import type { ButtonProps } from './Button.vue'
import type { LinkPropsKeys } from './Link.vue'
import type { ModalProps } from './Modal.vue'
import type { ComponentConfig } from '../types/tv'

type ConfirmationModal = ComponentConfig<typeof theme, AppConfig, 'confirmationModal'>

export type ConfirmationModalAction = 'primary' | 'secondary' | 'tertiary'

export type ConfirmationModalButton = Omit<ButtonProps, LinkPropsKeys>

export interface ConfirmationModalProps extends Pick<ModalProps, 'open' | 'defaultOpen' | 'title' | 'description' | 'overlay' | 'scrollable' | 'transition' | 'content' | 'dismissible' | 'divider' | 'modal' | 'portal' | 'close' | 'closeIcon' | 'unmountOnHide'> {
  /** The text of the body. Use the `body` slot for richer content. */
  body?: string
  /**
   * The color of the primary button. Use `error` for destructive actions.
   * @defaultValue 'primary'
   */
  color?: ButtonProps['color']
  /**
   * The main action, aligned to the end. An `onClick` that returns a promise keeps the modal open, with the button loading, until it resolves.
   * `{ color: 'primary' }`{lang="ts-type"}
   */
  primary?: ConfirmationModalButton
  /**
   * The alternative action, displayed before the primary button.
   * `{ color: 'neutral', variant: 'outline' }`{lang="ts-type"}
   */
  secondary?: ConfirmationModalButton
  /**
   * The least prominent action, aligned to the start.
   * `{ color: 'neutral', variant: 'ghost' }`{lang="ts-type"}
   */
  tertiary?: ConfirmationModalButton
  /**
   * Show the primary button as loading, disable the other buttons and prevent the modal from being dismissed.
   * @defaultValue false
   */
  loading?: boolean
  /**
   * The element focused when the modal opens.
   * Defaults to the primary button, or to the secondary (then tertiary) button when `color` is `error`, so Enter does not confirm a destructive action.
   */
  initialFocus?: ConfirmationModalAction | 'close'
  class?: any
  ui?: ConfirmationModal['slots'] & ModalProps['ui']
}

export interface ConfirmationModalEmits {
  'update:open': [value: boolean]
  'primary': []
  'secondary': []
  'tertiary': []
  /** Emitted with the action that closed the modal. Resolves `useOverlay().open()`. */
  'close': [action: ConfirmationModalAction]
  'after:leave': []
  'after:enter': []
  'close:prevent': []
}

export interface ConfirmationModalSlots {
  default?(props: { open: boolean }): VNode[]
  title?(props?: {}): VNode[]
  description?(props?: {}): VNode[]
  body?(props: { close: () => void }): VNode[]
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAppConfig } from '#imports'
import { useComponentProps } from '../composables/useComponentProps'
import { useForwardProps } from '../composables/useForwardProps'
import { omit } from '../utils'
import { tv } from '../utils/tv'
import UButton from './Button.vue'
import UModal from './Modal.vue'

const _props = withDefaults(defineProps<ConfirmationModalProps>(), {
  color: 'primary',
  close: true,
  dismissible: true,
  loading: false
})
const emits = defineEmits<ConfirmationModalEmits>()
const slots = defineSlots<ConfirmationModalSlots>()

const props = useComponentProps('confirmationModal', _props)

const appConfig = useAppConfig() as ConfirmationModal['AppConfig']

const modalProps = useForwardProps(props, ['open', 'defaultOpen', 'title', 'description', 'overlay', 'scrollable', 'transition', 'divider', 'modal', 'portal', 'close', 'closeIcon', 'unmountOnHide'])

const pending = ref<ConfirmationModalAction>()
const busy = computed(() => props.loading || !!pending.value)

const buttons = computed(() => {
  const defaults: Record<ConfirmationModalAction, ConfirmationModalButton> = {
    tertiary: { color: 'neutral', variant: 'ghost' },
    secondary: { color: 'neutral', variant: 'outline' },
    primary: { color: props.color }
  }

  return (['tertiary', 'secondary', 'primary'] as const).reduce((acc, action) => {
    const button = props[action]
    if (button) {
      const loading = pending.value === action || (action === 'primary' && props.loading)

      acc[action] = {
        ...defaults[action],
        ...omit(button, ['onClick']),
        loading: button.loading || loading,
        disabled: button.disabled || (busy.value && !loading)
      }
    }
    return acc
  }, {} as Partial<Record<ConfirmationModalAction, ConfirmationModalButton>>)
})

const focusTarget = computed(() => {
  if (props.initialFocus) {
    return props.initialFocus
  }
  if (props.color === 'error') {
    return props.secondary ? 'secondary' : props.tertiary ? 'tertiary' : undefined
  }
  return props.primary ? 'primary' : undefined
})

const contentProps = computed(() => ({
  ...props.content,
  onOpenAutoFocus: (event: Event) => {
    props.content?.onOpenAutoFocus?.(event)

    const target = focusTarget.value && (event.target as HTMLElement | null)?.querySelector<HTMLElement>(`[data-slot="${focusTarget.value}"]`)
    if (target && !event.defaultPrevented) {
      event.preventDefault()
      target.focus()
    }
  }
}))

// eslint-disable-next-line vue/no-dupe-keys
const ui = computed(() => tv({ extend: theme, ...(appConfig.ui?.confirmationModal || {}) })())

const modalUi = computed(() => ({
  ...omit(props.ui || {}, ['actions', 'primary', 'secondary', 'tertiary']),
  content: ui.value.content({ class: props.ui?.content }),
  body: ui.value.body({ class: props.ui?.body }),
  footer: ui.value.footer({ class: props.ui?.footer })
}))

async function onAction(action: ConfirmationModalAction, event: MouseEvent, close: () => void) {
  if (busy.value) {
    return
  }

  const onClick = props[action]?.onClick
  const callbacks = Array.isArray(onClick) ? onClick : [onClick]

  pending.value = action
  try {
    await Promise.all(callbacks.map(fn => fn?.(event)))
  } finally {
    pending.value = undefined
  }

  // A union of event names matches no single `defineEmits` overload
  ;(emits as (event: ConfirmationModalAction) => void)(action)
  emits('close', action)
  close()
}
</script>

<template>
  <UModal
    v-bind="modalProps"
    :content="contentProps"
    :dismissible="props.dismissible && !busy"
    :class="props.class"
    :ui="modalUi"
    @update:open="emits('update:open', $event)"
    @after:leave="emits('after:leave')"
    @after:enter="emits('after:enter')"
    @close:prevent="emits('close:prevent')"
  >
    <template v-if="!!slots.default" #default="slotProps">
      <slot v-bind="slotProps" />
    </template>

    <template v-if="!!slots.title" #title>
      <slot name="title" />
    </template>

    <template v-if="!!slots.description" #description>
      <slot name="description" />
    </template>

    <template v-if="props.body || !!slots.body" #body="{ close }">
      <slot name="body" :close="close">
        {{ props.body }}
      </slot>
    </template>

    <template v-if="buttons.primary || buttons.secondary || buttons.tertiary" #footer="{ close }">
      <UButton
        v-if="buttons.tertiary"
        v-bind="buttons.tertiary"
        data-slot="tertiary"
        :class="ui.tertiary({ class: props.ui?.tertiary })"
        @click="onAction('tertiary', $event, close)"
      />

      <div v-if="buttons.primary || buttons.secondary" data-slot="actions" :class="ui.actions({ class: props.ui?.actions })">
        <UButton
          v-if="buttons.secondary"
          v-bind="buttons.secondary"
          data-slot="secondary"
          :class="ui.secondary({ class: props.ui?.secondary })"
          @click="onAction('secondary', $event, close)"
        />
        <UButton
          v-if="buttons.primary"
          v-bind="buttons.primary"
          data-slot="primary"
          :class="ui.primary({ class: props.ui?.primary })"
          @click="onAction('primary', $event, close)"
        />
      </div>
    </template>
  </UModal>
</template>
