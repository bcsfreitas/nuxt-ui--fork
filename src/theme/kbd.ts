import type { ModuleOptions } from '../module'
import { controlPyFromHeight, controlRadius } from './utils/control-geometry'

export default (options: Required<ModuleOptions>) => ({
  // The recipe's corner with `--py` derived from the fixed height; without `lh` it keeps today's `rounded-sm`
  base: ['inline-flex items-center justify-center px-1 rounded-(--ui-kbd-radius)', controlRadius('--ui-kbd-radius'), '[--ui-kbd-radius:var(--radius-sm)] font-medium font-sans uppercase'],
  variants: {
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
    size: {
      sm: `h-4 ${controlPyFromHeight('--spacing(4)')} min-w-[16px] text-[10px]`,
      md: `h-5 ${controlPyFromHeight('--spacing(5)')} min-w-[20px] text-[11px]`,
      lg: `h-6 ${controlPyFromHeight('--spacing(6)')} min-w-[24px] text-[12px]`
    }
  },
  compoundVariants: [...(options.theme.colors || []).map((color: string) => ({
    color,
    variant: 'solid',
    class: `text-inverted bg-${color}`
  })), ...(options.theme.colors || []).map((color: string) => ({
    color,
    variant: 'outline',
    class: `ring ring-inset ring-transparent control-edge-${color}/50 shadow-(--ui-control-edge-shadow) text-${color}`
  })), ...(options.theme.colors || []).map((color: string) => ({
    color,
    variant: 'soft',
    class: `text-${color} bg-${color}/10`
  })), ...(options.theme.colors || []).map((color: string) => ({
    color,
    variant: 'subtle',
    class: `ring ring-inset ring-transparent control-edge-${color}/25 shadow-(--ui-control-edge-shadow) text-${color} bg-${color}/10`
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
  }],
  defaultVariants: {
    variant: 'outline',
    color: 'neutral',
    size: 'lg'
  }
})
