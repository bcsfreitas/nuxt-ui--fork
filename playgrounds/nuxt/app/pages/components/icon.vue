<script setup lang="ts">
const sizes = ['size-3', 'size-4', 'size-5', 'size-6', 'size-8', 'size-10']
const modes: ('css' | 'svg')[] = ['css', 'svg']

const attrs = reactive({
  class: ['size-5'],
  mode: ['css'] as ('css' | 'svg')[]
})

const icons = ['i-lucide-rocket', 'i-lucide-house', 'i-lucide-search', 'i-lucide-settings', 'i-lucide-bell', 'i-lucide-heart', 'i-lucide-star', 'i-lucide-check', 'i-lucide-x', 'i-lucide-chevron-down', 'i-lucide-arrow-right', 'i-lucide-loader-circle']
</script>

<template>
  <Navbar>
    <USelect v-model="attrs.class" :items="sizes" multiple />
    <USelect v-model="attrs.mode" :items="modes" multiple />
  </Navbar>

  <Matrix v-slot="props" :attrs="attrs" container-class="flex-row flex-wrap">
    <UIcon v-for="icon in icons" :key="icon" :name="icon" v-bind="props" />
  </Matrix>
</template>
