<script setup lang="ts">
import theme from '#build/ui/badge'

const colors = Object.keys(theme.variants.color)
const variants = Object.keys(theme.variants.variant)
const sizes = Object.keys(theme.variants.size)

const attrs = reactive({
  color: [theme.defaultVariants.color],
  variant: [theme.defaultVariants.variant],
  size: [theme.defaultVariants.size]
})
</script>

<template>
  <Navbar />

  <Matrix v-slot="props" :attrs="attrs">
    <UBadge label="Badge" v-bind="props" />
  </Matrix>
</template>
