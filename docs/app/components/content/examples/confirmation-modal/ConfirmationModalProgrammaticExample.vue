<script setup lang="ts">
import { UConfirmationModal } from '#components'

const toast = useToast()
const overlay = useOverlay()

const modal = overlay.create(UConfirmationModal)

async function open() {
  const action = await modal.open({
    title: 'Publish this game?',
    description: 'Everyone in the program will be able to play it.',
    primary: { label: 'Publish' },
    secondary: { label: 'Cancel' }
  })

  if (action === 'primary') {
    toast.add({ title: 'Game published', color: 'success' })
  }
}
</script>

<template>
  <UButton label="Open" color="neutral" variant="subtle" @click="open" />
</template>
