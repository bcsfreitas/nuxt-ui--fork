import type { ModuleOptions } from '../module'
import { fieldGroupVariant } from './field-group'
import { controlLeadingIcon, controlPadding, controlPaddingSquare, controlRadius, controlTrailingIcon } from './utils/control-geometry'

export default (options: Required<ModuleOptions>) => ({
  slots: {
    base: ['rounded-(--ui-badge-radius)', controlRadius('--ui-badge-radius'), 'font-medium inline-flex items-center', controlPadding],
    label: 'truncate',
    leadingIcon: controlLeadingIcon,
    // Line-height box, read from the badge's absolute line heights below; the size's plain value is the upstream avatar for browsers without `lh`
    leadingAvatar: 'shrink-0 size-(--ui-badge-avatar-size) supports-[height:1lh]:[--ui-badge-avatar-size:1lh]',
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
      solid: '',
      outline: '',
      soft: '',
      subtle: ''
    },
    // Each size keeps its upstream block padding as `--py`; the plain `--px` / radius / icon size are the fallback for browsers without `cap` / `lh`
    size: {
      xs: {
        base: '[--py:--spacing(0.5)] [--px:--spacing(1)] [--ui-badge-radius:var(--radius-sm)] [--ui-control-icon-size:--spacing(2.5)] [--ui-control-icon-trim:--spacing(0.5)] text-[8px]/3 gap-1',
        leadingAvatar: '[--ui-badge-avatar-size:--spacing(4)]',
        leadingAvatarSize: '3xs'
      },
      sm: {
        base: '[--py:--spacing(1)] [--px:--spacing(1.5)] [--ui-badge-radius:var(--radius-sm)] [--ui-control-icon-size:--spacing(2.5)] [--ui-control-icon-trim:--spacing(0.5)] text-[10px]/3 gap-1',
        leadingAvatar: '[--ui-badge-avatar-size:--spacing(4)]',
        leadingAvatarSize: '3xs'
      },
      md: {
        base: '[--py:--spacing(1)] [--px:--spacing(2)] [--ui-control-icon-size:--spacing(3.5)] [--ui-control-icon-trim:--spacing(0.5)] text-xs/4 gap-1',
        leadingAvatar: '[--ui-badge-avatar-size:--spacing(4)]',
        leadingAvatarSize: '3xs'
      },
      lg: {
        base: '[--py:--spacing(1)] [--px:--spacing(2)] [--ui-control-icon-size:--spacing(4)] [--ui-control-icon-trim:--spacing(1)] text-sm/5 gap-1.5',
        leadingAvatar: '[--ui-badge-avatar-size:--spacing(5)]',
        leadingAvatarSize: '2xs'
      },
      xl: {
        base: '[--py:--spacing(1)] [--px:--spacing(2.5)] [--ui-control-icon-size:--spacing(5)] [--ui-control-icon-trim:--spacing(1)] text-base/6 gap-1.5',
        leadingAvatar: '[--ui-badge-avatar-size:--spacing(5)]',
        leadingAvatarSize: '2xs'
      }
    },
    square: {
      true: ''
    }
  },
  compoundVariants: [...(options.theme.colors || []).map((color: string) => ({
    color,
    variant: 'solid',
    class: `bg-${color} text-inverted`
  })), ...(options.theme.colors || []).map((color: string) => ({
    color,
    variant: 'outline',
    class: `ring ring-inset ring-transparent control-edge-${color}/50 shadow-(--ui-control-edge-shadow) bg-(--ui-control-fill-base) text-${color}`
  })), ...(options.theme.colors || []).map((color: string) => ({
    color,
    variant: 'soft',
    class: `bg-${color}/10 text-${color}`
  })), ...(options.theme.colors || []).map((color: string) => ({
    color,
    variant: 'subtle',
    class: `ring ring-inset ring-transparent control-edge-${color}/25 shadow-(--ui-control-edge-shadow) bg-(--ui-control-fill) control-fill-${color}/10 text-${color}`
  })), {
    color: 'neutral',
    variant: 'solid',
    class: 'text-inverted bg-inverted'
  }, {
    color: 'neutral',
    variant: 'outline',
    class: 'ring ring-inset ring-transparent shadow-(--ui-shadow-control) text-default bg-default'
  }, {
    color: 'neutral',
    variant: 'soft',
    class: 'text-default bg-elevated'
  }, {
    color: 'neutral',
    variant: 'subtle',
    class: 'ring ring-inset ring-transparent shadow-(--ui-shadow-control) text-default bg-elevated'
  }, {
    square: true,
    class: controlPaddingSquare
  }, {
    // A prefix/suffix in a FieldGroup takes the group corner so both ends of the bar match. Repeats the gated form to replace the badge's own
    fieldGroup: ['horizontal', 'vertical'],
    class: '[--ui-badge-radius:var(--ui-field-group-radius,var(--radius-md))] supports-[height:1lh]:[--ui-badge-radius:var(--ui-field-group-radius,var(--radius-md))]'
  }],
  defaultVariants: {
    color: 'primary',
    variant: 'solid',
    size: 'lg'
  }
})
