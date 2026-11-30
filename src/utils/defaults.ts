import icons from '../theme/icons'
import { pick } from '../runtime/utils'
import type { ModuleOptions } from '../module'

export function resolveColors(colors?: string[]) {
  return colors?.length
    ? [...new Set(['primary', ...colors])]
    : ['primary', 'secondary', 'success', 'info', 'warning', 'error']
}

export function getDefaultConfig(theme?: ModuleOptions['theme']) {
  return {
    colors: pick({
      primary: 'green',
      secondary: 'blue',
      success: 'green',
      info: 'blue',
      warning: 'yellow',
      error: 'red',
      neutral: 'slate'
    }, [...(theme?.colors || []), 'neutral' as any]),
    icons,
    prefix: theme?.prefix,
    tv: {
      twMergeConfig: {
        prefix: theme?.prefix,
        // Theme tokens from `src/runtime/index.css` outside the t-shirt scale, so a consumer `inset-shadow-none` or `rounded-*` replaces them
        extend: {
          theme: {
            'inset-shadow': ['tabs-xs', 'tabs-sm', 'tabs-md', 'tabs-lg', 'tabs-xl'],
            'radius': ['surface']
          }
        }
      }
    }
  }
}

export const defaultOptions = {
  prefix: 'U',
  fonts: true,
  colorMode: true,
  theme: {
    colors: undefined,
    transitions: true,
    unstyled: false,
    defaultVariants: {
      color: undefined,
      size: undefined
    },
    prefix: undefined
  },
  prose: undefined,
  mdc: false,
  content: false,
  eslint: false
}
