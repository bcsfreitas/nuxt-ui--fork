<script setup lang="ts">
const variants = ['aurora', 'chroma', 'glass', 'flow', 'halo'] as const
</script>

<template>
  <div class="flex flex-col gap-6 p-10">
    <div v-for="v in variants" :key="v" class="flex items-center gap-4">
      <span class="w-16 text-sm text-muted">{{ v }}</span>
      <UButton :variant="v" size="xl" label="Book a Call" />
      <UButton :variant="v" size="md" label="Book a Call" />
      <UButton :variant="v" size="sm" icon="i-lucide-phone" label="Call" />
      <UButton :variant="v" color="success" size="md" label="Success" />
      <UButton :variant="v" color="error" size="md" label="Error" />
      <UButton :variant="v" size="md" label="Disabled" disabled />
    </div>
  </div>
</template>
