<script setup lang="ts">
import theme from '#build/ui/switch'

const colors = Object.keys(theme.variants.color)
const sizes = Object.keys(theme.variants.size)

const attrs = reactive({
  color: [theme.defaultVariants.color],
  size: [theme.defaultVariants.size]
})

const value = ref(true)
</script>

<template>
  <Navbar />

  <Matrix v-slot="props" :attrs="attrs">
    <USwitch v-model="value" label="Model value" v-bind="props" />
  </Matrix>
</template>
