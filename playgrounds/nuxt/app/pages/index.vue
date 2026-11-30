<script setup lang="ts">
import CopyElementButton from '../components/code-panel/CopyElementButton.vue'

const { open: codeOpen, toggle: toggleCode } = useCodePanel()
// "Copy element" reads the page's DOM and the code panel's state: client only, Nuxt playground in dev only
const editable = inject('code-panel', false)
const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})
</script>

<template>
  <UDashboardNavbar class="absolute top-0 inset-x-0 lg:border-b-0">
    <template #right>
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
    </template>
  </UDashboardNavbar>

  <div class="w-full max-w-(--ui-container) mt-16 space-y-8">
    <div class="text-center space-y-4">
      <h1 class="text-2xl font-bold text-primary">
        Playground
      </h1>
      <p class="max-w-sm mx-auto text-muted">
        Explore and test all Nuxt UI components in an interactive environment.
      </p>
    </div>

    <PlaygroundWall />
  </div>
</template>
