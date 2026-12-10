export default {
  slots: {
    root: 'rounded-surface overflow-hidden [&_img]:outline [&_img]:-outline-offset-1 [&_img]:outline-black/10 dark:[&_img]:outline-white/10',
    header: 'p-6 sm:px-6',
    title: 'text-highlighted text-xl text-balance font-semibold',
    description: 'mt-1 text-muted text-sm text-pretty',
    body: 'p-4 sm:p-6',
    footer: 'p-6 sm:px-6'
  },
  variants: {
    variant: {
      solid: {
        root: 'bg-inverted text-inverted',
        title: 'text-inverted',
        description: 'text-dimmed'
      },
      outline: {
        root: 'bg-default ring ring-default'
      },
      soft: {
        root: 'bg-elevated/50'
      },
      subtle: {
        root: 'bg-elevated/50 ring ring-default'
      },
      shaded: {
        root: 'bg-(--ui-card-bg) shadow-(--ui-card-shadow) [--ui-card-bg:var(--ui-bg)] [--ui-card-shadow:var(--ui-shadow-raised)] dark:[--ui-card-bg:var(--ui-bg-elevated)]'
      }
    },
    divider: {
      true: {
        root: 'divide-y divide-default'
      },
      false: {
        body: '[[data-slot=header]+&]:pt-0 [&:has(+[data-slot=footer])]:pb-0',
        footer: '[[data-slot=header]+&]:pt-0'
      }
    }
  },
  defaultVariants: {
    variant: 'shaded',
    divider: false
  }
}
