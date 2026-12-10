<template>
  <UConfirmationModal
    title="Archive this program?"
    :primary="{ label: 'Archive' }"
    :secondary="{ label: 'Cancel' }"
  >
    <UButton label="Open" color="neutral" variant="subtle" />

    <template #body>
      <ul class="list-disc ps-5 space-y-1">
        <li>Learners keep their progress.</li>
        <li>New enrollments are closed.</li>
      </ul>
    </template>
  </UConfirmationModal>
</template>
