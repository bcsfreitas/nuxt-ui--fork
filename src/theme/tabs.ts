import type { ModuleOptions } from '../module'
import { controlIconSize, controlLeadingIcon, controlPadding, controlPy, controlRadius } from './utils/control-geometry'

// Active-tab highlight shown before reka-ui's `TabsIndicator` mounts (SSR / pre-hydration).
// reka-ui only renders the real indicator on the client (it needs DOM measurements), so we gate
// a CSS-only pseudo-element fallback on the active trigger by the *absence* of the indicator
// element — the instant reka's measured indicator appears, this selector stops matching.
const ssr = (...classes: string[]) => classes.map(c => `in-[[data-slot=list]:not(:has([data-slot=indicator]))]:data-[state=active]:${c}`).join(' ')

export default (options: Required<ModuleOptions>) => ({
  slots: {
    root: 'flex items-center gap-2',
    // Sizes set `--py`, the list padding and the text size on the list, so the triggers and the pill indicator share the Button corner
    list: ['relative flex p-(--ui-tabs-list-p) group', controlRadius('--ui-tabs-trigger-radius')],
    indicator: 'absolute transition-[translate,width] duration-200 ease-out motion-reduce:transition-none',
    trigger: ['group relative inline-flex items-center min-w-0 data-[state=inactive]:text-muted hover:data-[state=inactive]:not-disabled:text-default font-medium rounded-(--ui-tabs-trigger-radius)', controlPadding, 'disabled:cursor-not-allowed disabled:opacity-75', options.theme.transitions && 'transition-colors'],
    leadingIcon: controlLeadingIcon,
    leadingAvatar: 'shrink-0',
    leadingAvatarSize: '',
    label: 'truncate',
    trailingBadge: 'shrink-0',
    trailingBadgeSize: 'sm',
    content: 'w-full rounded-md focus-visible:outline-3'
  },
  variants: {
    color: {
      ...Object.fromEntries((options.theme.colors || []).map((color: string) => [color, {
        content: `outline-focus-${color}`
      }])),
      neutral: {
        content: 'outline-focus-inverted'
      }
    },
    variant: {
      pill: {
        // Concentric around the triggers: their corner plus the list padding, 0 when `--ui-radius` is 0
        list: 'rounded-(--ui-tabs-list-radius) [--ui-tabs-list-radius:min(var(--ui-radius)_*_100,_var(--ui-tabs-trigger-radius)_+_var(--ui-tabs-list-p))]',
        trigger: ['grow', ssr('before:content-[\'\']', 'before:absolute', 'before:inset-0', 'before:rounded-(--ui-tabs-trigger-radius)', 'before:shadow-xs', 'before:-z-10', 'isolate')],
        indicator: 'rounded-(--ui-tabs-trigger-radius) shadow-xs'
      },
      link: {
        list: 'border-default',
        indicator: 'rounded-full',
        trigger: [ssr('after:content-[\'\']', 'after:absolute', 'after:rounded-full')]
      }
    },
    background: {
      true: '',
      false: ''
    },
    orientation: {
      horizontal: {
        root: 'flex-col',
        list: 'w-full',
        indicator: 'left-0 w-(--reka-tabs-indicator-size) translate-x-(--reka-tabs-indicator-position)',
        trigger: 'justify-center'
      },
      vertical: {
        list: 'flex-col',
        indicator: 'top-0 h-(--reka-tabs-indicator-size) translate-y-(--reka-tabs-indicator-position)'
      }
    },
    size: {
      xs: {
        list: `${controlPy.xs} [--ui-tabs-list-p:--spacing(1)] text-xs`,
        trigger: `${controlIconSize.xs} gap-1`,
        leadingAvatarSize: '3xs'
      },
      sm: {
        list: `${controlPy.sm} [--ui-tabs-list-p:--spacing(1.25)] text-xs`,
        trigger: `${controlIconSize.sm} gap-1.5`,
        leadingAvatarSize: '3xs'
      },
      md: {
        list: `${controlPy.md} [--ui-tabs-list-p:--spacing(1.5)] text-sm`,
        trigger: `${controlIconSize.md} gap-1.5`,
        leadingAvatarSize: '2xs'
      },
      lg: {
        list: `${controlPy.lg} [--ui-tabs-list-p:--spacing(1.75)] text-sm`,
        trigger: `${controlIconSize.lg} gap-2`,
        leadingAvatarSize: '2xs'
      },
      xl: {
        list: `${controlPy.xl} [--ui-tabs-list-p:--spacing(2)] text-base`,
        trigger: `${controlIconSize.xl} gap-2`,
        leadingAvatarSize: 'xs'
      }
    }
  },
  compoundVariants: [{
    variant: 'pill',
    background: true,
    class: {
      list: 'bg-elevated'
    }
  }, {
    variant: 'pill',
    background: true,
    size: 'xs',
    class: {
      list: 'inset-shadow-tabs-xs'
    }
  }, {
    variant: 'pill',
    background: true,
    size: 'sm',
    class: {
      list: 'inset-shadow-tabs-sm'
    }
  }, {
    variant: 'pill',
    background: true,
    size: 'md',
    class: {
      list: 'inset-shadow-tabs-md'
    }
  }, {
    variant: 'pill',
    background: true,
    size: 'lg',
    class: {
      list: 'inset-shadow-tabs-lg'
    }
  }, {
    variant: 'pill',
    background: true,
    size: 'xl',
    class: {
      list: 'inset-shadow-tabs-xl'
    }
  }, {
    orientation: 'horizontal',
    variant: 'pill',
    class: {
      indicator: 'inset-y-(--ui-tabs-list-p)'
    }
  }, {
    orientation: 'horizontal',
    variant: 'link',
    class: {
      list: 'border-b -mb-px',
      indicator: '-bottom-px h-px',
      trigger: ssr('after:inset-x-0', 'after:-bottom-[calc(var(--spacing)+1px)]', 'after:h-px')
    }
  }, {
    orientation: 'vertical',
    variant: 'pill',
    class: {
      indicator: 'inset-x-(--ui-tabs-list-p)',
      list: 'items-center',
      trigger: 'w-full justify-center'
    }
  }, {
    orientation: 'vertical',
    variant: 'link',
    class: {
      list: 'border-s -ms-px',
      indicator: '-start-px w-px',
      trigger: ssr('after:inset-y-0', 'after:-start-[calc(var(--spacing)+1px)]', 'after:w-px')
    }
  }, ...(options.theme.colors || []).map((color: string) => ({
    color,
    variant: 'pill',
    class: {
      indicator: `bg-${color}`,
      trigger: [`data-[state=active]:text-inverted outline-focus-${color} focus-visible:outline-3`, ssr(`before:bg-${color}`)]
    }
  })), {
    color: 'neutral',
    variant: 'pill',
    class: {
      list: '[--ui-tabs-segment-bg:var(--ui-bg)] [--ui-tabs-segment-shadow:var(--shadow-xs)] dark:[--ui-tabs-segment-bg:var(--ui-bg-accented)] dark:[--ui-tabs-segment-shadow:var(--shadow-segment-edge)]',
      indicator: 'bg-(--ui-tabs-segment-bg) shadow-(--ui-tabs-segment-shadow)',
      trigger: [`data-[state=active]:text-highlighted outline-focus-inverted focus-visible:outline-3`, ssr('before:bg-(--ui-tabs-segment-bg)', 'before:shadow-(--ui-tabs-segment-shadow)')]
    }
  }, ...(options.theme.colors || []).map((color: string) => ({
    color,
    variant: 'link',
    class: {
      indicator: `bg-${color}`,
      trigger: [`data-[state=active]:text-${color} outline-focus-${color} focus-visible:outline-3`, ssr(`after:bg-${color}`)]
    }
  })), {
    color: 'neutral',
    variant: 'link',
    class: {
      indicator: 'bg-inverted',
      trigger: [`data-[state=active]:text-highlighted outline-focus-inverted focus-visible:outline-3`, ssr('after:bg-inverted')]
    }
  }],
  defaultVariants: {
    color: 'primary',
    variant: 'pill',
    size: 'lg',
    background: true
  }
})
