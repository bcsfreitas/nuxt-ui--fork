<script setup lang="ts">
import { onMounted, ref } from 'vue'
import theme from '#build/ui/progress'

const colors = Object.keys(theme.variants.color)
const sizes = Object.keys(theme.variants.size)
const animations = Object.keys(theme.variants.animation)
const orientations = Object.keys(theme.variants.orientation)

const attrs = reactive({
  color: [theme.defaultVariants.color],
  size: [theme.defaultVariants.size],
  animation: [theme.defaultVariants.animation]
})

const orientation = ref('horizontal' as keyof typeof theme.variants.orientation)

const value1 = ref(0)
const value2 = ref(0)
const max = ['Waiting...', 'Cloning...', 'Migrating...', 'Deploying...', 'Done!']

onMounted(() => {
  setInterval(() => {
    if (value1.value === 100) {
      value1.value = 0
      return
    }

    value1.value += 25
  }, 1000)

  setInterval(() => {
    if (value2.value === 4) {
      value2.value = 0
      return
    }

    value2.value += 1
  }, 1000)
})
</script>

<template>
  <Navbar />

  <Matrix
    v-slot="props"
    :attrs="attrs"
    :container-props="{ 'data-orientation': orientation }"
    container-class="gap-4 data-[orientation=horizontal]:w-48 data-[orientation=vertical]:h-48 data-[orientation=vertical]:flex-row"
  >
    <UProgress :orientation="orientation" v-bind="props" />

  </Matrix>
</template>
