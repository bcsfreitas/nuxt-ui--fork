<script setup lang="ts">
const toast = useToast()

async function remove() {
  await new Promise<void>(resolve => setTimeout(resolve, 1500))

  toast.add({ title: 'Member removed', color: 'success' })
}
</script>

<template>
  <UConfirmationModal
    title="Remove this member?"
    description="They will lose access to the cohort."
    color="error"
    :primary="{ label: 'Remove', onClick: remove }"
    :secondary="{ label: 'Cancel' }"
  >
    <UButton label="Open" color="neutral" variant="subtle" />
  </UConfirmationModal>
</template>
