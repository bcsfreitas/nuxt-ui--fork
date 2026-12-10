---
title: ConfirmationModal
description: A modal that asks the user to confirm an action, with up to three buttons.
category: overlay
keywords:
  - confirm
  - dialog
  - alert dialog
  - prompt
links:
  - label: GitHub
    icon: i-simple-icons-github
    to: https://github.com/nuxt/ui/blob/v4/src/runtime/components/ConfirmationModal.vue
navigation.badge: Soon
---

## Usage

The ConfirmationModal is built on top of the [Modal](/docs/components/modal). Use a [Button](/docs/components/button) or any other component in its default slot to open it, or open it [programmatically](#programmatic-usage).

Use the `title` and `description` props for the header, and the `primary` prop for the button that confirms the action.

::component-code
---
prettier: true
ignore:
  - title
  - description
  - primary
  - secondary
  - tertiary
props:
  title: 'Leave without saving?'
  description: 'Your changes will be lost.'
  primary:
    label: 'Leave'
  secondary:
    label: 'Keep editing'
slots:
  default: |

    <UButton label="Open" color="neutral" variant="subtle" />
---

:u-button{label="Open" color="neutral" variant="subtle"}
::

::note
Clicking a button emits an event with its name (`primary`, `secondary` or `tertiary`), then `close` with that name, and closes the modal.
::

### Buttons

Use the `primary`, `secondary` and `tertiary` props to display up to three buttons. Each one accepts the props of the [Button](/docs/components/button) and is only rendered when set.

- `primary` and `secondary` are aligned to the end, with the primary button last.
- `tertiary` is aligned to the start.

::component-code
---
prettier: true
ignore:
  - title
  - description
  - primary
  - secondary
  - tertiary
  - body
props:
  title: 'Complete this task again?'
  description: 'Pathway: Game Design Basics'
  body: 'You completed this task before. Do you want to complete it again for this pathway?'
  primary:
    label: 'Mark done'
  secondary:
    label: 'Do it'
  tertiary:
    label: 'Cancel'
slots:
  default: |

    <UButton label="Open" color="neutral" variant="subtle" />
---

:u-button{label="Open" color="neutral" variant="subtle"}
::

### Body

Use the `body` prop to add a text between the header and the buttons. Use the [`#body`](#with-body-slot) slot for richer content.

::component-code
---
prettier: true
ignore:
  - title
  - description
  - primary
  - secondary
  - tertiary
props:
  title: 'Publish this game?'
  body: 'Everyone in the program will be able to play it. You can unpublish it at any time.'
  primary:
    label: 'Publish'
  secondary:
    label: 'Cancel'
slots:
  default: |

    <UButton label="Open" color="neutral" variant="subtle" />
---

:u-button{label="Open" color="neutral" variant="subtle"}
::

### Color

Use the `color` prop to change the color of the primary button. Use `error` for destructive actions.

::component-code
---
prettier: true
ignore:
  - title
  - description
  - primary
  - secondary
  - tertiary
props:
  color: error
  title: 'Delete this post?'
  description: 'This action cannot be undone.'
  primary:
    label: 'Delete'
  secondary:
    label: 'Cancel'
slots:
  default: |

    <UButton label="Open" color="neutral" variant="subtle" />
---

:u-button{label="Open" color="neutral" variant="subtle"}
::

::tip
With the `error` color, the secondary button is focused when the modal opens, so pressing :kbd{value="Enter"} does not confirm the destructive action. Use the `initial-focus` prop to choose the focused button yourself.
::

### Loading

Use the `loading` prop while the action is running: the primary button shows a loading icon, the other buttons are disabled and the modal cannot be dismissed.

::component-code
---
prettier: true
ignore:
  - title
  - description
  - primary
  - secondary
  - tertiary
props:
  loading: true
  title: 'Remove this member?'
  description: 'They will lose access to the cohort.'
  primary:
    label: 'Remove'
  secondary:
    label: 'Cancel'
slots:
  default: |

    <UButton label="Open" color="neutral" variant="subtle" />
---

:u-button{label="Open" color="neutral" variant="subtle"}
::

### Close

Use the `close` prop to customize or hide the close button, like in the [Modal](/docs/components/modal#close).

::component-code
---
prettier: true
ignore:
  - title
  - description
  - primary
  - secondary
  - tertiary
props:
  close: false
  title: 'You are all set'
  description: 'Your enrollment code was created.'
  primary:
    label: 'Got it'
slots:
  default: |

    <UButton label="Open" color="neutral" variant="subtle" />
---

:u-button{label="Open" color="neutral" variant="subtle"}
::

### Divider

Use the `divider` prop to draw a line between the header, body and footer, like in the [Modal](/docs/components/modal#divider).

::component-code
---
prettier: true
ignore:
  - title
  - description
  - primary
  - secondary
  - tertiary
  - body
props:
  divider: true
  title: 'Publish this game?'
  body: 'Everyone in the program will be able to play it.'
  primary:
    label: 'Publish'
  secondary:
    label: 'Cancel'
slots:
  default: |

    <UButton label="Open" color="neutral" variant="subtle" />
---

:u-button{label="Open" color="neutral" variant="subtle"}
::

## Examples

### With an async action

When the `onClick` of a button returns a promise, the modal stays open with that button loading until the promise resolves. If it rejects, the modal stays open.

::component-example
---
name: 'confirmation-modal-async-example'
---
::

### Programmatic usage

You can use the [`useOverlay`](/docs/composables/use-overlay) composable to open a ConfirmationModal programmatically. The promise resolves with the name of the clicked button, or `undefined` when the modal is dismissed.

::warning
Make sure to wrap your app with the [`App`](/docs/components/app) component which uses the [`OverlayProvider`](https://github.com/nuxt/ui/blob/v4/src/runtime/components/OverlayProvider.vue) component.
::

::component-example
---
name: 'confirmation-modal-programmatic-example'
---
::

### With body slot

Use the `#body` slot to display richer content than the `body` prop.

::component-example
---
name: 'confirmation-modal-body-slot-example'
---
::

## API

### Props

:component-props

### Slots

:component-slots

### Emits

:component-emits

## Theme

:component-theme

## Changelog

:component-changelog
