import { pillPadding } from './helpers'

export default {
  slots: {
    base: ['rounded-md font-medium', pillPadding, 'bg-default'],
    label: 'truncate',
    icon: 'shrink-0 size-4'
  },
  variants: {
    size: {
      sm: 'text-xs gap-1',
      md: {
        base: 'text-sm gap-1.5',
        icon: 'size-5'
      },
      lg: `${pillPadding} text-base gap-2`
    },
    color: {
      primary: '',
      neutral: ''
    },
    variant: {
      solid: '',
      outline: 'ring ring-inset'
    },
    block: {
      true: 'w-full'
    }
  },
  compoundVariants: [{
    color: 'primary',
    variant: 'solid',
    class: 'bg-primary text-inverted rounded-lg'
  }, {
    color: 'neutral',
    variant: 'outline',
    class: {
      base: 'ring-accented',
      icon: 'text-muted'
    }
  }, {
    size: 'sm',
    block: true,
    class: 'rounded-none'
  }],
  defaultVariants: {
    color: 'primary',
    variant: 'solid',
    size: 'md'
  }
}
