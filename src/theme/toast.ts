import type { ModuleOptions } from '../module'

export default (options: Required<ModuleOptions>) => ({
  slots: {
    root: 'relative group overflow-hidden bg-default shadow-(--ui-shadow-overlay) rounded-lg focus-visible:ring p-4 flex gap-2.5',
    wrapper: 'w-0 flex-1 flex flex-col',
    title: 'text-sm text-balance font-medium text-highlighted',
    description: 'text-sm text-pretty text-muted',
    icon: 'shrink-0 size-5',
    avatar: 'shrink-0',
    avatarSize: '2xl',
    actions: 'flex gap-1.5 shrink-0',
    progress: 'absolute inset-x-0 bottom-0',
    close: 'p-0 relative after:absolute after:-inset-1'
  },
  variants: {
    color: {
      ...Object.fromEntries((options.theme.colors || []).map((color: string) => [color, {
        root: `outline-focus-${color} focus-visible:outline-2 focus-visible:ring-${color}`,
        icon: `text-${color}`
      }])),
      neutral: {
        root: 'outline-focus-inverted focus-visible:outline-2 focus-visible:ring-inverted',
        icon: 'text-highlighted'
      }
    },
    orientation: {
      horizontal: {
        root: 'items-center',
        actions: 'items-center'
      },
      vertical: {
        root: 'items-start',
        actions: 'items-start mt-2.5'
      }
    },
    title: {
      true: {
        description: 'mt-1'
      }
    }
  },
  defaultVariants: {
    color: 'primary'
  }
})
