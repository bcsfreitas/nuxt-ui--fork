import type { ModuleOptions } from '../module'

export default (options: Required<ModuleOptions>) => ({
  slots: {
    root: 'relative flex items-start',
    base: ['group/switch relative inline-flex items-center shrink-0 rounded-full border-2 border-transparent focus-visible:outline-2 before:absolute before:-inset-1 pointer-coarse:before:-inset-1.5 before:rounded-full before:content-[""] data-[state=unchecked]:bg-(--ui-text-highlighted)/6 not-data-disabled:data-[state=unchecked]:hover:bg-(--ui-text-highlighted)/10 not-data-disabled:data-[state=unchecked]:active:bg-(--ui-text-highlighted)/13 contrast-more:data-[state=unchecked]:border-control', options.theme.transitions && 'transition-colors duration-150'],
    container: 'flex items-center',
    thumb: 'group pointer-events-none rounded-full bg-white ring-0 transition-[translate,width] duration-150 ease-[ease] motion-reduce:transition-none data-[state=unchecked]:translate-x-0 data-[state=unchecked]:rtl:-translate-x-0 flex items-center justify-center',
    icon: ['absolute shrink-0 group-data-[state=unchecked]:text-dimmed opacity-0 size-10/12', options.theme.transitions && 'transition-[color,opacity] duration-150'],
    wrapper: 'ms-2',
    label: 'block font-medium text-default',
    description: 'text-muted'
  },
  variants: {
    color: {
      ...Object.fromEntries((options.theme.colors || []).map((color: string) => [color, {
        base: `data-[state=checked]:bg-${color} not-data-disabled:data-[state=checked]:hover:bg-${color}/90 outline-focus-${color}`,
        icon: `group-data-[state=checked]:text-${color}`
      }])),
      neutral: {
        base: 'data-[state=checked]:bg-inverted not-data-disabled:data-[state=checked]:hover:bg-inverted/90 outline-focus-inverted',
        thumb: 'data-[state=checked]:bg-default',
        icon: 'group-data-[state=checked]:text-highlighted'
      }
    },
    size: {
      xs: {
        base: 'w-6',
        container: 'h-4',
        thumb: 'size-3 group-not-data-disabled/switch:group-hover/switch:w-3.5 group-not-data-disabled/switch:group-active/switch:w-4 data-[state=checked]:translate-x-[calc(--spacing(5)-100%)] data-[state=checked]:rtl:translate-x-[calc(100%-(--spacing(5)))]',
        wrapper: 'text-xs'
      },
      sm: {
        base: 'w-7',
        container: 'h-4',
        thumb: 'size-3.5 group-not-data-disabled/switch:group-hover/switch:w-4 group-not-data-disabled/switch:group-active/switch:w-4.5 data-[state=checked]:translate-x-[calc(--spacing(6)-100%)] data-[state=checked]:rtl:translate-x-[calc(100%-(--spacing(6)))]',
        wrapper: 'text-xs'
      },
      md: {
        base: 'w-7.5',
        container: 'h-5',
        thumb: 'size-4 group-not-data-disabled/switch:group-hover/switch:w-4.5 group-not-data-disabled/switch:group-active/switch:w-5 data-[state=checked]:translate-x-[calc(--spacing(6.5)-100%)] data-[state=checked]:rtl:translate-x-[calc(100%-(--spacing(6.5)))]',
        wrapper: 'text-sm'
      },
      lg: {
        base: 'w-8.5',
        container: 'h-5',
        thumb: 'size-4.5 group-not-data-disabled/switch:group-hover/switch:w-5 group-not-data-disabled/switch:group-active/switch:w-5.5 data-[state=checked]:translate-x-[calc(--spacing(7.5)-100%)] data-[state=checked]:rtl:translate-x-[calc(100%-(--spacing(7.5)))]',
        wrapper: 'text-sm'
      },
      xl: {
        base: 'w-9.5',
        container: 'h-6',
        thumb: 'size-5 group-not-data-disabled/switch:group-hover/switch:w-5.5 group-not-data-disabled/switch:group-active/switch:w-6 data-[state=checked]:translate-x-[calc(--spacing(8.5)-100%)] data-[state=checked]:rtl:translate-x-[calc(100%-(--spacing(8.5)))]',
        wrapper: 'text-base'
      }
    },
    checked: {
      true: {
        icon: 'group-data-[state=checked]:opacity-100'
      }
    },
    unchecked: {
      true: {
        icon: 'group-data-[state=unchecked]:opacity-100'
      }
    },
    loading: {
      true: {
        icon: 'animate-spin'
      }
    },
    highlight: {
      true: ''
    },
    required: {
      true: {
        label: 'after:content-[\'*\'] after:ms-0.5 after:text-error'
      }
    },
    disabled: {
      true: {
        base: 'cursor-not-allowed',
        label: 'cursor-not-allowed',
        description: 'cursor-not-allowed'
      }
    }
  },
  compoundVariants: [
    ...(options.theme.colors || []).map((color: string) => ({
      color,
      highlight: true,
      class: {
        base: `ring ring-${color}`
      }
    })),
    {
      color: 'neutral',
      highlight: true,
      class: {
        base: 'ring ring-inverted'
      }
    },
    // Loading also disables the switch, but it keeps its colors so a checked switch still reads as on
    {
      disabled: true,
      loading: false,
      class: {
        base: 'data-[state=checked]:bg-(--ui-text-highlighted)/5 data-[state=unchecked]:bg-(--ui-text-highlighted)/5',
        thumb: 'bg-(--ui-text-highlighted)/30 data-[state=checked]:bg-(--ui-text-highlighted)/30',
        wrapper: 'opacity-75'
      }
    }
  ],
  defaultVariants: {
    color: 'primary',
    size: 'lg'
  }
})
