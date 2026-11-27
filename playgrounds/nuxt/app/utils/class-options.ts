import type { ClassLabel } from './theme-inspect'

/** One choice of the class popover */
export interface ClassOption {
  class: string
  /** What the class resolves to: `6px`, `500`, `pill` */
  value?: string
  /** The row's class */
  current?: true
  /** Typed in the search, not in the list */
  typed?: true
}

export interface ClassOptionsContext {
  /** The app's theme colors (`primary`, `neutral`…), from `appConfig.ui.colors` */
  colors: string[]
}

type Scale = Array<[suffix: string, value: string]>

// Radius tokens of the module (`--radius-*` = `--ui-radius` 0.25rem × n), plus Tailwind's none and full
const RADIUS: Scale = [['none', '0px'], ['xs', '2px'], ['sm', '4px'], ['md', '6px'], ['lg', '8px'], ['xl', '12px'], ['2xl', '16px'], ['3xl', '24px'], ['full', 'pill']]
const TEXT_SIZE: Scale = [['xs', '12px'], ['sm', '14px'], ['base', '16px'], ['lg', '18px'], ['xl', '20px'], ['2xl', '24px'], ['3xl', '30px']]
const WEIGHT: Scale = [['light', '300'], ['normal', '400'], ['medium', '500'], ['semibold', '600'], ['bold', '700']]
// Tailwind's spacing scale (`--spacing` 0.25rem), the steps the themes use
const SPACING: Scale = ['0', '0.5', '1', '1.5', '2', '2.5', '3', '3.5', '4', '5', '6', '8'].map(step => [step, `${Number(step) * 4}px`])

const BACKGROUNDS = ['default', 'muted', 'elevated', 'accented', 'inverted']
const TEXTS = ['dimmed', 'muted', 'toned', 'default', 'highlighted', 'inverted']

const SAFE_CLASS = /^[^\s'"`\\]+$/

function fromScale(prefix: string, scale: Scale) {
  return scale.map(([suffix, value]): ClassOption => ({ class: `${prefix}-${suffix}`, value }))
}

function fromNames(prefix: string, names: string[]) {
  return names.map((name): ClassOption => ({ class: `${prefix}-${name}` }))
}

function listFor(label: ClassLabel, current: string, { colors }: ClassOptionsContext): ClassOption[] {
  switch (label) {
    case 'Radius':
      return fromScale(/^rounded-(?:[setrbl]|ss|se|es|ee|tl|tr|bl|br)-/.exec(current)?.[0].slice(0, -1) ?? 'rounded', RADIUS)
    case 'Fill':
      return [...fromNames('bg', [...BACKGROUNDS, ...colors]), { class: 'bg-transparent' }]
    case 'Text':
      return fromNames('text', [...TEXTS, ...colors])
    case 'Text size':
      return fromScale('text', TEXT_SIZE)
    case 'Weight':
      return fromScale('font', WEIGHT)
    case 'Gap':
      return fromScale(/^gap-[xy]-/.test(current) ? current.slice(0, 5) : 'gap', SPACING)
    case 'Padding': {
      const prefix = /^p[xytrbles]?-/.exec(current)?.[0].slice(0, -1)
      return prefix ? fromScale(prefix, SPACING) : []
    }
    default:
      return []
  }
}

/**
 * The popover's choices for a row: the property's list from the project's tokens and the Tailwind scale,
 * the row's class first and marked `current`. Labels without a list (Other, Hover, Focus…) get the current class only.
 */
export function classOptions(label: ClassLabel, current: string, context: ClassOptionsContext): ClassOption[] {
  const list = listFor(label, current, context)
  const own = list.find(option => option.class === current)
  return [{ ...own, class: current, current: true }, ...list.filter(option => option !== own)]
}

/** The options containing `query`, then the typed text itself when it is one safe class that is not listed */
export function filterClassOptions(options: ClassOption[], query: string): ClassOption[] {
  const typed = query.trim()
  if (!typed) {
    return options
  }
  const matches = options.filter(option => option.class.includes(typed))
  const listed = options.some(option => option.class === typed)
  return !listed && SAFE_CLASS.test(typed) && !typed.includes('${') ? [...matches, { class: typed, typed: true }] : matches
}
