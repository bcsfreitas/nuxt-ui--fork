import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'pathe'
import { describe, it, expect } from 'vitest'
import blogPost from '../../src/theme/blog-post'
import button from '../../src/theme/button'
import checkbox from '../../src/theme/checkbox'
import commandPalette from '../../src/theme/command-palette'
import contentNavigation from '../../src/theme/content/content-navigation'
import contextMenu from '../../src/theme/context-menu'
import dropdownMenu from '../../src/theme/dropdown-menu'
import editorSuggestionMenu from '../../src/theme/editor-suggestion-menu'
import input from '../../src/theme/input'
import inputMenu from '../../src/theme/input-menu'
import inputNumber from '../../src/theme/input-number'
import inputTags from '../../src/theme/input-tags'
import listbox from '../../src/theme/listbox'
import navigationMenu from '../../src/theme/navigation-menu'
import pageCard from '../../src/theme/page-card'
import pinInput from '../../src/theme/pin-input'
import radioGroup from '../../src/theme/radio-group'
import select from '../../src/theme/select'
import selectMenu from '../../src/theme/select-menu'
import switchTheme from '../../src/theme/switch'
import tabs from '../../src/theme/tabs'
import textarea from '../../src/theme/textarea'
import tree from '../../src/theme/tree'
import { themeSlots as slots } from './theme-slots'

describe('menu highlight', () => {
  it.each([
    ['CommandPalette', commandPalette],
    ['ContextMenu', contextMenu],
    ['DropdownMenu', dropdownMenu],
    ['EditorSuggestionMenu', editorSuggestionMenu],
    ['InputMenu', inputMenu],
    ['Listbox', listbox],
    ['Select', select],
    ['SelectMenu', selectMenu]
  ])('%s paints highlighted items with the highlight token', (_, theme) => {
    const item = slots(theme).item!

    expect(item.some(cls => /^data-highlighted:(?:not-data-disabled:)?before:bg-highlight$/.test(cls))).toBe(true)
    expect(item.some(cls => cls.endsWith('before:bg-elevated/50'))).toBe(false)
  })

  it('a consumer background on highlighted items replaces the token', () => {
    const item = slots(dropdownMenu, {}, { item: 'data-highlighted:before:bg-error/20' }).item!

    expect(item).toContain('data-highlighted:before:bg-error/20')
    expect(item).not.toContain('data-highlighted:before:bg-highlight')
  })

  it('DropdownMenu and ContextMenu also paint open submenus with the token', () => {
    for (const theme of [dropdownMenu, contextMenu]) {
      expect(slots(theme).item).toContain('data-[state=open]:before:bg-highlight')
    }
  })

  it('NavigationMenu hovers links with the token', () => {
    expect(slots(navigationMenu, { orientation: 'horizontal' }).link).toContain('hover:before:bg-highlight')
    expect(slots(navigationMenu, { orientation: 'horizontal' }).childLink).toContain('hover:before:bg-highlight')
  })
})

describe('selected fill', () => {
  const fills = (classes: string[]) => classes.filter(cls => cls.startsWith('before:bg-'))

  it.each([
    ['Tree', tree, { selected: true }, 'link'],
    ['ContentNavigation', contentNavigation, { variant: 'pill', active: true, highlight: false }, 'link'],
    ['NavigationMenu link', navigationMenu, { variant: 'pill', active: true, highlight: false }, 'link'],
    ['NavigationMenu child link', navigationMenu, { active: true }, 'childLink']
  ] as const)('%s paints the selected row with the selected token', (_, theme, variants, slot) => {
    expect(fills(slots(theme, variants)[slot]!)).toEqual(['before:bg-selected'])
  })

  it.each([
    ['Tree', tree, { selected: true }, 'link'],
    ['NavigationMenu child link', navigationMenu, { active: true }, 'childLink']
  ] as const)('%s lets a consumer fill win over the selected token', (_, theme, variants, slot) => {
    expect(fills(slots(theme, variants, { [slot]: 'before:bg-accented' })[slot]!)).toEqual(['before:bg-accented'])
  })
})

describe('focus ring', () => {
  it.each([
    ['Input', input],
    ['Textarea', textarea],
    ['InputNumber', inputNumber],
    ['PinInput', pinInput],
    ['Select', select]
  ])('%s swaps its edge for a 1px focus line and a light halo', (_, theme) => {
    const base = slots(theme, { color: 'primary', variant: 'outline' }).base!

    expect(base).toContain('focus-visible:ring-field-primary-600')
    expect(base).toContain('dark:focus-visible:ring-focus-primary')
    expect(base).toContain('focus-visible:shadow-none')
    expect(base).toEqual(expect.arrayContaining(['outline-primary/20', 'focus-visible:outline-3']))
    expect(base).not.toContain('focus-visible:ring-2')
    expect(base).not.toContain('focus-visible:ring-primary')
  })

  it('neutral fields use the inverted focus color', () => {
    expect(slots(input, { color: 'neutral', variant: 'subtle' }).base).toContain('focus-visible:ring-focus-inverted')
  })

  it('InputMenu with tags rings the wrapper in the focus color', () => {
    const base = slots(inputMenu, { color: 'error', variant: 'outline', multiple: true }).base!

    expect(base).toContain('has-focus-visible:ring-field-error-600')
    expect(base).toContain('dark:has-focus-visible:ring-focus-error')
  })

  it.each([
    ['Input', input],
    ['Textarea', textarea],
    ['InputNumber', inputNumber],
    ['InputMenu', inputMenu],
    ['InputTags', inputTags],
    ['PinInput', pinInput],
    ['Select', select],
    ['SelectMenu', selectMenu]
  ])('%s paints the highlight ring in the focus color', (_, theme) => {
    const base = slots(theme, { color: 'error', variant: 'outline', highlight: true }).base!

    expect(base).toContain('ring-focus-error')
    expect(base).not.toContain('ring-error')
  })

  it('neutral highlighted fields use the inverted focus color', () => {
    const base = slots(input, { color: 'neutral', variant: 'outline', highlight: true }).base!

    expect(base).toContain('ring-focus-inverted')
    expect(base).not.toContain('ring-inverted')
  })

  it('a consumer ring color replaces the focus color', () => {
    const base = slots(input, { color: 'primary', variant: 'outline' }, { base: 'focus-visible:ring-error' }).base!

    expect(base).toContain('focus-visible:ring-error')
    expect(base).not.toContain('focus-visible:ring-field-primary-600')
    expect(base).toContain('focus-visible:outline-3')
  })
})

describe('focus outline', () => {
  it.each([
    ['Button', button, { color: 'primary', variant: 'solid' }, 'base', 'primary'],
    ['Button (neutral outline)', button, { color: 'neutral', variant: 'outline' }, 'base', 'inverted'],
    ['Checkbox', checkbox, { color: 'primary', variant: 'list', indicator: 'start' }, 'base', 'primary'],
    ['Checkbox card', checkbox, { color: 'neutral', variant: 'card' }, 'root', 'inverted'],
    ['RadioGroup', radioGroup, { color: 'primary', variant: 'list', indicator: 'start' }, 'base', 'primary'],
    ['Switch', switchTheme, { color: 'primary' }, 'base', 'primary'],
    ['Tabs', tabs, { color: 'primary', variant: 'pill' }, 'trigger', 'primary'],
    ['Listbox', listbox, { color: 'error' }, 'root', 'error'],
    ['PageCard', pageCard, { to: true }, 'root', 'primary'],
    ['BlogPost', blogPost, { to: true }, 'root', 'primary']
  ] as const)('%s tints its focus outline with the focus color', (_, theme, variants, slot, token) => {
    const classes = slots(theme, variants)[slot]!

    expect(classes).toContain(`outline-focus-${token}`)
    expect(classes).not.toContain(`outline-${token}/25`)
  })

  it('a consumer outline color replaces the focus color', () => {
    const base = slots(button, { color: 'primary', variant: 'solid' }, { base: 'outline-error/50' }).base!

    expect(base).toContain('outline-error/50')
    expect(base).not.toContain('outline-focus-primary')
    expect(base).toContain('focus-visible:outline-2')
  })

  it('a consumer outline color on a slot replaces the focus color', () => {
    const base = slots(checkbox, { color: 'primary', variant: 'list', indicator: 'start' }, { base: 'outline-inverted' }).base!

    expect(base).toContain('outline-inverted')
    expect(base).not.toContain('outline-focus-primary')
  })

  it('no theme keeps a 25% focus outline color', () => {
    const root = join(process.cwd(), 'src/theme')
    const files = readdirSync(root, { recursive: true, encoding: 'utf-8' }).filter(file => file.endsWith('.ts'))
    const leftovers = files.flatMap(file => [...readFileSync(join(root, file), 'utf-8').matchAll(/\boutline-(?:\$\{\w+!?\}|[a-z]+)\/25\b/g)].map(match => `${file}: ${match[0]}`))

    expect(files.length).toBeGreaterThan(100)
    expect(leftovers).toEqual([])
  })
})
