import type { ModuleOptions } from '../module'

// Shared with `checkbox-group` and `radio-group`, which style the same states on their own slots.
export const hover = 'hover:not-has-disabled:not-has-aria-disabled:not-has-focus-visible:not-has-data-[state=checked]:'

// `list` puts focus on the control, which is the click target there. `card` and `table`
// render the root as a label wrapping everything, so focus belongs on the card itself,
// as it does whenever the control is `sr-only`.
export const focusControl = (token: string) => `outline-focus-${token} focus-visible:outline-solid focus-visible:outline-2 focus-visible:ring-${token}`
export const focusCard = (token: string) => `outline-focus-${token} has-focus-visible:outline-2 not-has-disabled:has-focus-visible:border-${token} has-focus-visible:z-[1]`

export default (options: Required<ModuleOptions>) => ({
  slots: {
    root: 'relative flex items-start',
    container: 'flex items-center',
    base: 'rounded-(--ui-checkbox-radius) ring ring-inset ring-transparent data-[state=unchecked]:shadow-(--ui-shadow-control) enabled:hover:data-[state=unchecked]:shadow-(--ui-shadow-control-hover) focus-visible:outline-none',
    indicator: 'flex items-center justify-center size-full rounded-[inherit] text-inverted animate-[scale-in_200ms_var(--ease-out)] [&>[data-slot=icon]]:animate-[check-draw_250ms_var(--ease-out)_50ms_both] rtl:[&>[data-slot=icon]]:animate-[check-draw-rtl_250ms_var(--ease-out)_50ms_both]',
    icon: 'shrink-0',
    wrapper: 'w-full',
    label: 'block font-medium text-default',
    description: 'text-muted'
  },
  variants: {
    color: {
      ...Object.fromEntries((options.theme.colors || []).map((color: string) => [color, {
        indicator: `bg-${color}`
      }])),
      neutral: {
        indicator: 'bg-inverted'
      }
    },
    variant: {
      list: {
        root: ''
      },
      card: {
        root: [`border border-default rounded-lg ${hover}bg-elevated/50`, options.theme.transitions && 'transition-colors']
      }
    },
    indicator: {
      start: {
        root: 'flex-row',
        base: 'relative before:absolute before:-inset-(--ui-hit-inset) before:content-[""]',
        wrapper: 'ms-2'
      },
      end: {
        root: 'flex-row-reverse',
        base: 'relative before:absolute before:-inset-(--ui-hit-inset) before:content-[""]',
        wrapper: 'me-2'
      },
      hidden: {
        base: 'sr-only',
        wrapper: 'flex flex-col items-center gap-1 text-center'
      }
    },
    size: {
      xs: {
        base: 'size-3 [--ui-checkbox-radius:max(0px,min(var(--ui-radius)_*_100,_var(--ui-radius)_+_(--spacing(3)_-_1rem)_/_4))] [--ui-hit-inset:var(--ui-hit-inset-group,--spacing(1.5))] pointer-coarse:[--ui-hit-inset:var(--ui-hit-inset-group,--spacing(2.5))]',
        icon: 'size-2.5',
        container: 'h-4',
        wrapper: 'text-xs'
      },
      sm: {
        base: 'size-3.5 [--ui-checkbox-radius:max(0px,min(var(--ui-radius)_*_100,_var(--ui-radius)_+_(--spacing(3.5)_-_1rem)_/_4))] [--ui-hit-inset:var(--ui-hit-inset-group,--spacing(1.25))] pointer-coarse:[--ui-hit-inset:var(--ui-hit-inset-group,--spacing(2.25))]',
        icon: 'size-3',
        container: 'h-4',
        wrapper: 'text-xs'
      },
      md: {
        base: 'size-4 [--ui-checkbox-radius:max(0px,min(var(--ui-radius)_*_100,_var(--ui-radius)_+_(--spacing(4)_-_1rem)_/_4))] [--ui-hit-inset:var(--ui-hit-inset-group,--spacing(1))] pointer-coarse:[--ui-hit-inset:var(--ui-hit-inset-group,--spacing(2))]',
        icon: 'size-3.5',
        container: 'h-5',
        wrapper: 'text-sm'
      },
      lg: {
        base: 'size-4.5 [--ui-checkbox-radius:max(0px,min(var(--ui-radius)_*_100,_var(--ui-radius)_+_(--spacing(4.5)_-_1rem)_/_4))] [--ui-hit-inset:var(--ui-hit-inset-group,--spacing(1))] pointer-coarse:[--ui-hit-inset:var(--ui-hit-inset-group,--spacing(1.75))]',
        icon: 'size-4',
        container: 'h-5',
        wrapper: 'text-sm'
      },
      xl: {
        base: 'size-5 [--ui-checkbox-radius:max(0px,min(var(--ui-radius)_*_100,_var(--ui-radius)_+_(--spacing(5)_-_1rem)_/_4))] [--ui-hit-inset:var(--ui-hit-inset-group,--spacing(1))] pointer-coarse:[--ui-hit-inset:var(--ui-hit-inset-group,--spacing(1.5))]',
        icon: 'size-4.5',
        container: 'h-6',
        wrapper: 'text-base'
      }
    },
    required: {
      true: {
        label: 'after:content-[\'*\'] after:ms-0.5 after:text-error'
      }
    },
    disabled: {
      true: {
        root: 'opacity-75',
        base: 'cursor-not-allowed',
        label: 'cursor-not-allowed',
        description: 'cursor-not-allowed'
      }
    },
    highlight: {
      true: '',
      false: ''
    },
    checked: {
      true: ''
    }
  },
  compoundVariants: [
    {
      indicator: 'hidden',
      class: {
        container: 'h-auto'
      }
    },
    {
      variant: 'card',
      highlight: false,
      class: {
        root: `${hover}border-accented`
      }
    },
    { size: 'xs', indicator: 'hidden', class: { icon: 'size-3' } },
    { size: 'sm', indicator: 'hidden', class: { icon: 'size-3.5' } },
    { size: 'md', indicator: 'hidden', class: { icon: 'size-4' } },
    { size: 'lg', indicator: 'hidden', class: { icon: 'size-4.5' } },
    { size: 'xl', indicator: 'hidden', class: { icon: 'size-5' } },
    { size: 'xs', variant: 'card', class: { root: 'p-2.5' } },
    { size: 'sm', variant: 'card', class: { root: 'p-3' } },
    { size: 'md', variant: 'card', class: { root: 'p-3.5' } },
    { size: 'lg', variant: 'card', class: { root: 'p-4' } },
    { size: 'xl', variant: 'card', class: { root: 'p-4.5' } },
    ...[...(options.theme.colors || []).map((color: string) => [color, color]), ['neutral', 'inverted']].map(([color, token]: string[]) => ({
      color,
      variant: 'list',
      indicator: ['start', 'end'],
      class: {
        base: focusControl(token!)
      }
    })),
    ...[...(options.theme.colors || []).map((color: string) => [color, color]), ['neutral', 'inverted']].map(([color, token]: string[]) => ({
      color,
      variant: 'card',
      class: {
        root: focusCard(token!)
      }
    })),
    ...[...(options.theme.colors || []).map((color: string) => [color, color]), ['neutral', 'inverted']].map(([color, token]: string[]) => ({
      color,
      variant: 'list',
      indicator: 'hidden',
      class: {
        root: focusCard(token!)
      }
    })),
    ...(options.theme.colors || []).map((color: string) => ({
      color,
      variant: 'card',
      class: {
        root: `has-data-[state=checked]:border-${color}/50 has-data-[state=checked]:bg-${color}/10`
      }
    })),
    {
      color: 'neutral',
      variant: 'card',
      class: {
        root: 'has-data-[state=checked]:border-inverted/50 has-data-[state=checked]:bg-elevated'
      }
    },
    {
      variant: 'card',
      disabled: true,
      class: {
        root: 'cursor-not-allowed'
      }
    },
    ...(options.theme.colors || []).map((color: string) => ({
      color,
      indicator: 'hidden',
      highlight: true,
      class: {
        root: `not-has-disabled:not-has-aria-disabled:border-${color} not-has-disabled:not-has-aria-disabled:has-data-[state=checked]:border-${color}`
      }
    })),
    {
      color: 'neutral',
      indicator: 'hidden',
      highlight: true,
      class: {
        root: 'not-has-disabled:not-has-aria-disabled:border-inverted not-has-disabled:not-has-aria-disabled:has-data-[state=checked]:border-inverted'
      }
    },
    ...(options.theme.colors || []).map((color: string) => ({
      color,
      highlight: true,
      class: {
        base: `ring-${color}`
      }
    })),
    {
      color: 'neutral',
      highlight: true,
      class: {
        base: 'ring-inverted'
      }
    }
  ],
  defaultVariants: {
    highlight: false,
    size: 'lg',
    color: 'primary',
    variant: 'list',
    indicator: 'start'
  }
})
