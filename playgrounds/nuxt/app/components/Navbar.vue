<script setup lang="ts">
import { useRoute, useRouter } from '#imports'
import { defaultThemeContext, provideThemeContext } from '@nuxt/ui/composables'
import { upperName } from '../utils'
import CopyElementButton from './code-panel/CopyElementButton.vue'

const route = useRoute()
const router = useRouter()

// The Design tab's Preview reaches the page through a `<UTheme>`: keep the navbar's own controls out of it
provideThemeContext(defaultThemeContext)

defineProps<{
  to?: string
}>()

const name = computed(() => route.path.split('/').pop() as string)
const title = computed(() => upperName(name.value))

const components = inject<{ to: string, label: string }[]>('components')

const { open: codeOpen, toggle: toggleCode } = useCodePanel()
// "Copy element" reads the page's DOM and the code panel's routes: client only, Nuxt playground in dev only
const editable = inject('code-panel', false)
const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})

const index = computed(() => components?.findIndex(component => component.to === route.path) ?? -1)

function navigate(index: number) {
  router.push(components?.[index]?.to as string)
}

defineShortcuts({
  j: () => navigate(index.value + 1),
  k: () => navigate(index.value - 1)
})
</script>

<template>
  <UDashboardNavbar
    :title="title"
    :ui="{
      left: 'shrink-0',
      right: 'shrink overflow-x-auto py-2'
    }"
    class="absolute top-0 inset-x-0 z-5 bg-default"
  >
    <template #toggle>
      <UDashboardSidebarToggle size="sm" variant="outline" class="ring-default" />
      <UDashboardSidebarCollapse size="sm" variant="outline" class="ring-default" />
    </template>

    <template #leading>
      <UFieldGroup size="sm">
        <UButton
          icon="i-lucide-chevron-left"
          color="neutral"
          variant="outline"
          :disabled="index === 0"
          class="ring-default"
          aria-label="Previous component"
          @click="navigate(index - 1)"
        />
        <UButton
          icon="i-lucide-chevron-right"
          color="neutral"
          variant="outline"
          :disabled="index === (components?.length ?? 0) - 1"
          class="ring-default"
          aria-label="Next component"
          @click="navigate(index + 1)"
        />
      </UFieldGroup>
    </template>

    <template #trailing>
      <UButton
        icon="i-lucide-code-xml"
        color="neutral"
        :variant="codeOpen ? 'soft' : 'ghost'"
        size="xs"
        :aria-pressed="codeOpen"
        aria-label="Edit page code"
        @click="toggleCode"
      />
      <CopyElementButton v-if="editable && mounted" />

      <slot name="trailing">
        <UButton
          icon="i-lucide-external-link"
          :to="to || `https://ui.nuxt.com/docs/components/${name}`"
          color="neutral"
          variant="ghost"
          size="xs"
          aria-label="Open component in docs"
        />
      </slot>
    </template>

    <template #right>
      <slot />
    </template>
  </UDashboardNavbar>
</template>
