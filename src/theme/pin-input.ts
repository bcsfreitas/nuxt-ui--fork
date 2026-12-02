import type { ModuleOptions } from '../module'
import { controlPy, controlRadius } from './utils/control-geometry'

export default (options: Required<ModuleOptions>) => ({
  slots: {
    root: 'relative inline-flex items-center gap-1.5',
    // Square cells: the inline padding equals the block padding
    base: ['rounded-(--ui-pin-radius) py-(--py) px-(--py) border-0 placeholder:text-muted text-center disabled:cursor-not-allowed disabled:opacity-75', controlRadius('--ui-pin-radius'), options.theme.transitions && 'transition-colors'],
    separator: 'text-dimmed flex items-center justify-center'
  },
  variants: {
    size: {
      xs: {
        base: `${controlPy.xs} size-6 text-sm/4`
      },
      sm: {
        base: `${controlPy.sm} size-7 text-sm/4`
      },
      md: {
        base: `${controlPy.md} size-8 text-base/5`
      },
      lg: {
        base: `${controlPy.lg} size-9 text-base/5`
      },
      xl: {
        base: `${controlPy.xl} size-10 text-base`
      }
    },
    variant: {
      outline: 'text-highlighted bg-default ring ring-inset ring-transparent shadow-(--ui-shadow-control) enabled:hover:not-focus-visible:shadow-(--ui-shadow-control-hover)',
      soft: 'text-highlighted bg-elevated/50 hover:bg-elevated focus:bg-elevated disabled:bg-elevated/50',
      subtle: 'text-highlighted bg-elevated ring ring-inset ring-transparent shadow-(--ui-shadow-control) enabled:hover:not-focus-visible:shadow-(--ui-shadow-control-hover)',
      ghost: 'text-highlighted bg-transparent hover:bg-elevated focus:bg-elevated disabled:bg-transparent dark:disabled:bg-transparent',
      none: 'text-highlighted bg-transparent focus:outline-none'
    },
    color: {
      ...Object.fromEntries((options.theme.colors || []).map((color: string) => [color, ''])),
      neutral: ''
    },
    highlight: {
      true: ''
    },
    fixed: {
      false: ''
    }
  },
  compoundVariants: [...(options.theme.colors || []).map((color: string) => ({
    color,
    variant: ['outline', 'subtle'],
    class: `outline-${color}/20 focus-visible:outline-3 focus-visible:shadow-none focus-visible:ring-field-${color}-600 dark:focus-visible:ring-focus-${color}`
  })), ...(options.theme.colors || []).map((color: string) => ({
    color,
    variant: ['soft', 'ghost'],
    class: `outline-focus-${color} focus-visible:outline-2`
  })), ...(options.theme.colors || []).map((color: string) => ({
    color,
    highlight: true,
    class: `ring ring-inset ring-focus-${color}`
  })), {
    color: 'neutral',
    variant: ['outline', 'subtle'],
    class: 'outline-inverted/20 focus-visible:outline-3 focus-visible:shadow-none focus-visible:ring-focus-inverted'
  }, {
    color: 'neutral',
    variant: ['soft', 'ghost'],
    class: 'outline-focus-inverted focus-visible:outline-2'
  }, {
    color: 'neutral',
    highlight: true,
    class: 'ring ring-inset ring-focus-inverted'
  }, {
    fixed: false,
    size: 'xs',
    class: 'md:text-xs'
  }, {
    fixed: false,
    size: 'sm',
    class: 'md:text-xs'
  }, {
    fixed: false,
    size: 'md',
    class: 'md:text-sm'
  }, {
    fixed: false,
    size: 'lg',
    class: 'md:text-sm'
  }],
  defaultVariants: {
    size: 'lg',
    color: 'primary',
    variant: 'outline'
  }
})
