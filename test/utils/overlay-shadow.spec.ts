import { readFileSync } from 'node:fs'
import { join } from 'pathe'
import { describe, it, expect } from 'vitest'
import contextMenu from '../../src/theme/context-menu'
import drawer from '../../src/theme/drawer'
import dropdownMenu from '../../src/theme/dropdown-menu'
import editorSuggestionMenu from '../../src/theme/editor-suggestion-menu'
import inputMenu from '../../src/theme/input-menu'
import modal from '../../src/theme/modal'
import navigationMenu from '../../src/theme/navigation-menu'
import popover from '../../src/theme/popover'
import select from '../../src/theme/select'
import selectMenu from '../../src/theme/select-menu'
import sidebar from '../../src/theme/sidebar'
import slideover from '../../src/theme/slideover'
import toast from '../../src/theme/toast'
import tooltip from '../../src/theme/tooltip'
import { themeSlots as slots } from './theme-slots'

const surfaces: [string, Parameters<typeof slots>[0], string, Record<string, unknown>][] = [
  ['Popover', popover, 'content', {}],
  ['Tooltip', tooltip, 'content', {}],
  ['DropdownMenu', dropdownMenu, 'content', {}],
  ['ContextMenu', contextMenu, 'content', {}],
  ['Select', select, 'content', {}],
  ['SelectMenu', selectMenu, 'content', {}],
  ['InputMenu', inputMenu, 'content', {}],
  ['EditorSuggestionMenu', editorSuggestionMenu, 'content', {}],
  ['NavigationMenu', navigationMenu, 'viewport', {}],
  ['Modal', modal, 'content', { fullscreen: false }],
  ['Drawer', drawer, 'content', {}],
  ['Toast', toast, 'root', {}],
  ['Sidebar floating', sidebar, 'inner', { variant: 'floating' }]
]

const overridable: typeof surfaces = [
  ...surfaces,
  ['Slideover', slideover, 'content', {}]
]

// A shadow utility at any breakpoint or state
const shadowClass = (c: string) => /(?:^|:)shadow-/.test(c)

describe('overlay shadow', () => {
  it.each(surfaces)('%s draws its edge and depth with the overlay token', (_, theme, slot, variants) => {
    const classes = slots(theme, variants)[slot]!

    expect(classes).toContain('shadow-(--ui-shadow-overlay)')
    expect(classes).not.toContain('ring-default')
    expect(classes).not.toContain('shadow-lg')
  })

  it('Slideover draws the overlay token from `sm` up through one plain shadow utility, without a ring', () => {
    const content = slots(slideover)['content']!

    expect(content).toEqual(expect.arrayContaining(['shadow-(--ui-slideover-shadow)', '[--ui-slideover-shadow:0_0_#0000]', 'sm:[--ui-slideover-shadow:var(--ui-shadow-overlay)]']))
    expect(content.filter(c => /:shadow-/.test(c))).toEqual([])
    expect(content).not.toContain('ring-default')
    expect(content).not.toContain('sm:ring')
  })

  it.each(overridable)('%s lets a consumer `shadow-none` drop the overlay shadow', (_, theme, slot, variants) => {
    const classes = slots(theme, variants, { [slot]: 'shadow-none' })[slot]!

    expect(classes.filter(shadowClass)).toEqual(['shadow-none'])
  })

  it.each(overridable)('%s lets a consumer `shadow-xl` replace the overlay shadow', (_, theme, slot, variants) => {
    const classes = slots(theme, variants, { [slot]: 'shadow-xl' })[slot]!

    expect(classes.filter(shadowClass)).toEqual(['shadow-xl'])
  })

  it.each(overridable)('%s keeps a consumer `ring` with its color', (_, theme, slot, variants) => {
    const classes = slots(theme, variants, { [slot]: 'ring ring-primary' })[slot]!

    expect(classes).toEqual(expect.arrayContaining(['ring', 'ring-primary']))
  })

  it('Toast draws its focus ring on top of the overlay shadow', () => {
    const root = slots(toast, { color: 'primary' })['root']!

    expect(root).toEqual(expect.arrayContaining(['shadow-(--ui-shadow-overlay)', 'focus-visible:ring', 'focus-visible:ring-primary']))
  })

  it('Popover takes the menus\' corner', () => {
    const popoverContent = slots(popover)['content']!
    const menuContent = slots(dropdownMenu)['content']!

    for (const token of ['rounded-(--ui-frame-radius)', '[--ui-frame-radius:var(--radius-xl)]']) {
      expect(menuContent).toContain(token)
      expect(popoverContent).toContain(token)
    }
    expect(popoverContent).not.toContain('rounded-md')
  })

  it('Popover lets a consumer radius win over the menus\' corner', () => {
    const content = slots(popover, {}, { content: 'rounded-none' })['content']!

    expect(content).toContain('rounded-none')
    expect(content).not.toContain('rounded-(--ui-frame-radius)')
  })
})

describe('overlay shadow token', () => {
  const css = readFileSync(join(process.cwd(), 'src/runtime/index.css'), 'utf-8')

  function block(selector: string, from = 0) {
    const start = css.indexOf(`${selector} {`, from)
    return css.slice(start, css.indexOf('}', start))
  }

  const contrast = css.indexOf('@media (prefers-contrast: more)')

  const formula = '--ui-shadow-overlay: 0 0 0 1px var(--ui-overlay-edge), var(--shadow-overlay-depth);'

  it('is a default border edge plus depth in light mode', () => {
    expect(block(':root, :host, .light')).toContain('--ui-overlay-edge: var(--ui-border);')
    expect(block(':root, :host, .light')).toContain(formula)
  })

  it('is a white 8% edge plus depth in dark mode', () => {
    expect(block('.dark')).toContain('--ui-overlay-edge: rgb(255 255 255 / 0.08);')
    expect(block('.dark')).toContain(formula)
  })

  it.each([':root, :host, .light', '.dark'])('is a solid control-edge line in high contrast (%s)', (selector) => {
    expect(block(selector, contrast)).toContain('--ui-overlay-edge: var(--ui-border-control);')
  })
})

describe('overlay arrow', () => {
  const arrows: [string, Parameters<typeof slots>[0], string][] = [
    ['Popover', popover, 'stroke'],
    ['Tooltip', tooltip, 'stroke'],
    ['DropdownMenu', dropdownMenu, 'stroke'],
    ['Select', select, 'stroke'],
    ['SelectMenu', selectMenu, 'stroke'],
    ['InputMenu', inputMenu, 'stroke'],
    ['NavigationMenu', navigationMenu, 'border']
  ]

  it.each(arrows)('%s outlines its arrow with the overlay edge color', (_, theme, property) => {
    const arrow = slots(theme)['arrow']!

    expect(arrow).toContain(`${property}-(--ui-overlay-edge)`)
    expect(arrow).not.toContain(`${property}-default`)
  })
})
