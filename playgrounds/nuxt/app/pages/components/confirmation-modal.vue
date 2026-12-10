<script setup lang="ts">
import { resolveComponent } from 'vue'
import type { Component } from 'vue'

const divider = ref(false)
const overlay = useOverlay()
const toast = useToast()

const modal = overlay.create(resolveComponent('UConfirmationModal') as Component)

async function openModal() {
  const action = await modal.open({
    title: 'Publish this game?',
    description: 'Everyone in the program will be able to play it.',
    primary: { label: 'Publish' },
    secondary: { label: 'Cancel' }
  })

  toast.add({ title: action ? `Closed with "${action}"` : 'Dismissed', color: action === 'primary' ? 'success' : 'neutral' })
}

function wait() {
  return new Promise<void>(resolve => setTimeout(resolve, 1500))
}
</script>

<template>
  <Navbar>
    <USwitch v-model="divider" label="Divider" />
  </Navbar>

  <div class="flex flex-col gap-2 min-h-0">
    <UConfirmationModal
      title="Complete this task again?"
      description="Pathway: Game Design Basics"
      body="You completed this task before. Do you want to complete it again for this pathway?"
      :primary="{ label: 'Mark done' }"
      :secondary="{ label: 'Do it' }"
      :tertiary="{ label: 'Cancel' }"
      :divider="divider"
    >
      <UButton label="Open with three buttons" color="neutral" variant="outline" />
    </UConfirmationModal>

    <UConfirmationModal
      title="Leave without saving?"
      description="Your changes will be lost."
      :primary="{ label: 'Leave' }"
      :secondary="{ label: 'Keep editing' }"
      :divider="divider"
    >
      <UButton label="Open with two buttons" color="neutral" variant="subtle" />
    </UConfirmationModal>

    <UConfirmationModal
      title="Delete this post?"
      description="This action cannot be undone."
      color="error"
      :primary="{ label: 'Delete', icon: 'i-lucide-trash' }"
      :secondary="{ label: 'Cancel' }"
      :divider="divider"
    >
      <UButton label="Open destructive" color="neutral" variant="outline" />
    </UConfirmationModal>

    <UConfirmationModal
      title="Remove this member?"
      description="They will lose access to the cohort."
      color="error"
      :primary="{ label: 'Remove', onClick: wait }"
      :secondary="{ label: 'Cancel' }"
      :divider="divider"
    >
      <UButton label="Open with async action" color="neutral" variant="subtle" />
    </UConfirmationModal>

    <UConfirmationModal
      title="You are all set"
      description="Your enrollment code was created."
      :close="false"
      :primary="{ label: 'Got it' }"
      :divider="divider"
    >
      <UButton label="Open with one button" color="neutral" variant="outline" />
    </UConfirmationModal>

    <UConfirmationModal
      title="Archive this program?"
      :primary="{ label: 'Archive' }"
      :secondary="{ label: 'Cancel' }"
      :tertiary="{ label: 'Learn more', icon: 'i-lucide-circle-help' }"
      :divider="divider"
    >
      <UButton label="Open with body slot" color="neutral" variant="subtle" />

      <template #body>
        <ul class="list-disc ps-5 space-y-1">
          <li>Learners keep their progress.</li>
          <li>New enrollments are closed.</li>
        </ul>
      </template>
    </UConfirmationModal>

    <UButton label="Open programmatically" color="neutral" variant="outline" @click="openModal" />
  </div>
</template>
