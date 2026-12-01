import type { ModuleOptions } from '../module'
import { fieldGroupVariant } from './field-group'
import { controlIconSize, controlLeadingIcon, controlPadding, controlPaddingSquare, controlPy, controlRadius, controlTrailingIcon } from './utils/control-geometry'

export default (options: Required<ModuleOptions>) => ({
  slots: {
    // A parent frame (Input slots) hands its concentric radius through `--ui-button-frame-radius`, so a consumer `rounded-*` class still wins
    base: [
      'rounded-[var(--ui-button-frame-radius,var(--ui-button-radius))]',
      controlRadius('--ui-button-radius'),
      'font-medium inline-flex items-center',
      controlPadding,
      'disabled:cursor-not-allowed aria-disabled:cursor-not-allowed disabled:opacity-75 aria-disabled:opacity-75',
      // The variants read the press scale; disabled, loading (disabled too) and reduced motion reset it to 1
      '[--ui-button-press-scale:0.96] motion-reduce:[--ui-button-press-scale:1] disabled:[--ui-button-press-scale:1] aria-disabled:[--ui-button-press-scale:1]',
      options.theme.transitions && 'transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,--tw-gradient-from,--tw-gradient-via,--tw-gradient-to,scale] ease-out'
    ],
    label: 'truncate',
    leadingIcon: controlLeadingIcon,
    leadingAvatar: 'shrink-0',
    leadingAvatarSize: '',
    trailingIcon: controlTrailingIcon
  },
  variants: {
    ...fieldGroupVariant,
    color: {
      ...Object.fromEntries((options.theme.colors || []).map((color: string) => [color, ''])),
      neutral: ''
    },
    variant: {
      solid: 'active:scale-(--ui-button-press-scale)',
      outline: 'active:scale-(--ui-button-press-scale)',
      soft: 'active:scale-(--ui-button-press-scale)',
      subtle: 'active:scale-(--ui-button-press-scale)',
      ghost: 'active:scale-(--ui-button-press-scale)',
      link: ''
    },
    size: {
      xs: {
        base: `${controlPy.xs} ${controlIconSize.xs} text-xs gap-1`,
        leadingAvatarSize: '3xs'
      },
      sm: {
        base: `${controlPy.sm} ${controlIconSize.sm} text-xs gap-1.5`,
        leadingAvatarSize: '3xs'
      },
      md: {
        base: `${controlPy.md} ${controlIconSize.md} text-sm gap-1.5`,
        leadingAvatarSize: '2xs'
      },
      lg: {
        base: `${controlPy.lg} ${controlIconSize.lg} text-sm gap-2`,
        leadingAvatarSize: '2xs'
      },
      xl: {
        base: `${controlPy.xl} ${controlIconSize.xl} text-base gap-2`,
        leadingAvatarSize: 'xs'
      }
    },
    block: {
      true: {
        base: 'w-full justify-center',
        trailingIcon: 'ms-auto'
      }
    },
    square: {
      true: ''
    },
    leading: {
      true: ''
    },
    trailing: {
      true: ''
    },
    loading: {
      true: ''
    },
    active: {
      true: {
        base: ''
      },
      false: {
        base: ''
      }
    }
  },
  compoundVariants: [...(options.theme.colors || []).map((color: string) => ({
    color,
    variant: 'solid',
    class: `text-inverted bg-${color} hover:bg-${color}/75 active:bg-${color}/75 disabled:bg-${color} aria-disabled:bg-${color} outline-focus-${color} focus-visible:outline-3`
  })), ...(options.theme.colors || []).map((color: string) => ({
    color,
    variant: 'outline',
    class: `ring ring-inset ring-transparent control-edge-${color}/50 shadow-(--ui-control-edge-shadow) not-disabled:not-aria-disabled:hover:shadow-(--ui-control-edge-shadow-hover) text-${color} bg-(--ui-control-fill) [--ui-control-fill:var(--ui-control-fill-base)] hover:control-fill-${color}/10 active:control-fill-${color}/10 disabled:[--ui-control-fill:var(--ui-control-fill-base)] aria-disabled:[--ui-control-fill:var(--ui-control-fill-base)] outline-focus-${color} focus-visible:outline-3 focus-visible:ring-${color}`
  })), ...(options.theme.colors || []).map((color: string) => ({
    color,
    variant: 'soft',
    class: `text-${color} bg-${color}/10 hover:bg-${color}/15 active:bg-${color}/15 outline-focus-${color} focus-visible:outline-3 disabled:bg-${color}/10 aria-disabled:bg-${color}/10`
  })), ...(options.theme.colors || []).map((color: string) => ({
    color,
    variant: 'subtle',
    class: `ring ring-inset ring-transparent control-edge-${color}/25 shadow-(--ui-control-edge-shadow) not-disabled:not-aria-disabled:hover:shadow-(--ui-control-edge-shadow-hover) text-${color} bg-(--ui-control-fill) control-fill-${color}/10 hover:control-fill-${color}/15 active:control-fill-${color}/15 disabled:control-fill-${color}/10 aria-disabled:control-fill-${color}/10 outline-focus-${color} focus-visible:outline-3 focus-visible:ring-${color}`
  })), ...(options.theme.colors || []).map((color: string) => ({
    color,
    variant: 'ghost',
    class: `text-${color} hover:bg-${color}/10 active:bg-${color}/10 outline-focus-${color} focus-visible:outline-3 disabled:bg-transparent aria-disabled:bg-transparent dark:disabled:bg-transparent dark:aria-disabled:bg-transparent`
  })), ...(options.theme.colors || []).map((color: string) => ({
    color,
    variant: 'link',
    class: `text-${color} hover:text-${color}/75 active:text-${color}/75 disabled:text-${color} aria-disabled:text-${color} outline-focus-${color} focus-visible:outline-3`
  })), {
    color: 'neutral',
    variant: 'solid',
    class: 'text-inverted bg-inverted hover:bg-inverted/90 active:bg-inverted/90 disabled:bg-inverted aria-disabled:bg-inverted outline-focus-inverted focus-visible:outline-3'
  }, {
    color: 'neutral',
    variant: 'outline',
    class: 'ring ring-inset ring-transparent shadow-(--ui-shadow-control) not-disabled:not-aria-disabled:hover:shadow-(--ui-shadow-control-hover) text-default bg-default hover:bg-elevated active:bg-elevated disabled:bg-default aria-disabled:bg-default outline-focus-inverted focus-visible:outline-3 focus-visible:ring-inverted'
  }, {
    color: 'neutral',
    variant: 'soft',
    class: 'text-default bg-elevated hover:bg-accented/75 active:bg-accented/75 outline-focus-inverted focus-visible:outline-3 disabled:bg-elevated aria-disabled:bg-elevated'
  }, {
    color: 'neutral',
    variant: 'subtle',
    class: 'ring ring-inset ring-transparent shadow-(--ui-shadow-control) not-disabled:not-aria-disabled:hover:shadow-(--ui-shadow-control-hover) text-default bg-elevated hover:bg-accented/75 active:bg-accented/75 disabled:bg-elevated aria-disabled:bg-elevated outline-focus-inverted focus-visible:outline-3 focus-visible:ring-inverted'
  }, {
    color: 'neutral',
    variant: 'ghost',
    class: 'text-default hover:bg-elevated active:bg-elevated outline-focus-inverted focus-visible:outline-3 hover:disabled:bg-transparent dark:hover:disabled:bg-transparent hover:aria-disabled:bg-transparent dark:hover:aria-disabled:bg-transparent'
  }, {
    color: 'neutral',
    variant: 'link',
    class: 'text-muted hover:text-default active:text-default disabled:text-muted aria-disabled:text-muted outline-focus-inverted focus-visible:outline-3'
  }, {
    square: true,
    class: controlPaddingSquare
  }, {
    loading: true,
    leading: true,
    class: {
      leadingIcon: 'animate-spin'
    }
  }, {
    loading: true,
    leading: false,
    trailing: true,
    class: {
      trailingIcon: 'animate-spin'
    }
  }],
  defaultVariants: {
    color: 'primary',
    variant: 'solid',
    size: 'lg'
  }
})
