export default {
  slots: {
    root: 'rounded-lg overflow-hidden',
    body: 'p-4'
  },
  variants: {
    variant: {
      solid: {
        root: 'bg-inverted'
      },
      outline: {
        root: 'ring ring-default'
      }
    },
    size: {
      sm: {
        body: 'p-2'
      },
      md: {}
    }
  },
  compoundVariants: [
    {
      variant: 'solid',
      size: 'sm',
      class: {
        root: 'rounded-md ring-default'
      }
    }
  ],
  defaultVariants: {
    variant: 'outline',
    size: 'md'
  }
}
