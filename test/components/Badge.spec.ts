import { describe, it, expect } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { renderEach } from '../component-render'
import Badge from '../../src/runtime/components/Badge.vue'
import theme from '#build/ui/badge'

describe('Badge', () => {
  const sizes = Object.keys(theme.variants.size) as any
  const variants = Object.keys(theme.variants.variant) as any

  renderEach(Badge, [
    // Props
    ['with label', { props: { label: 'Badge' } }],
    ...sizes.map((size: string) => [`with size ${size}`, { props: { label: 'Badge', size } }]),
    ...variants.map((variant: string) => [`with primary variant ${variant}`, { props: { label: 'Badge', variant } }]),
    ...variants.map((variant: string) => [`with neutral variant ${variant}`, { props: { label: 'Badge', variant, color: 'neutral' } }]),
    ['with icon', { props: { icon: 'i-lucide-rocket' } }],
    ['with leading and icon', { props: { leading: true, icon: 'i-lucide-arrow-left' } }],
    ['with leadingIcon', { props: { leadingIcon: 'i-lucide-arrow-left' } }],
    ['with trailing and icon', { props: { trailing: true, icon: 'i-lucide-arrow-right' } }],
    ['with trailingIcon', { props: { trailingIcon: 'i-lucide-arrow-right' } }],
    ['with avatar', { props: { avatar: { src: 'https://github.com/benjamincanac.png' } } }],
    ['with avatar and leadingIcon', { props: { avatar: { src: 'https://github.com/benjamincanac.png' }, leadingIcon: 'i-lucide-arrow-left' } }],
    ['with avatar and trailingIcon', { props: { avatar: { src: 'https://github.com/benjamincanac.png' }, trailingIcon: 'i-lucide-arrow-right' } }],
    ['with square', { props: { label: 'Badge', square: true } }],
    ['with as', { props: { label: 'Badge', as: 'div' } }],
    ['with class', { props: { label: 'Badge', class: 'rounded-full font-bold' } }],
    ['with ui', { props: { label: 'Badge', ui: { label: 'font-bold' } } }],
    // Slots
    ['with default slot', { slots: { default: () => 'Default slot' } }],
    ['with leading slot', { slots: { leading: () => 'Leading slot' } }],
    ['with trailing slot', { slots: { trailing: () => 'Trailing slot' } }]
  ])

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(Badge, {
      props: {
        label: 'Badge',
        icon: 'i-lucide-rocket',
        leadingIcon: 'i-lucide-arrow-left',
        trailingIcon: 'i-lucide-arrow-right',
        avatar: { src: 'https://github.com/benjamincanac.png' }
      }
    })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  it.each(sizes as string[])('carries the shared geometry recipe at size %s', async (size) => {
    const wrapper = await mountSuspended(Badge, { props: { label: 'Badge', size: size as any, icon: 'i-lucide-rocket', trailingIcon: 'i-lucide-arrow-right' } })

    const classes = wrapper.classes()
    expect(classes).toContain('py-(--py)')
    expect(classes).toContain('px-(--px)')
    expect(classes).toContain('rounded-(--ui-badge-radius)')
    expect(classes.filter(name => name.startsWith('[--py:'))).toHaveLength(1)
    // The size's own fallback padding and the optical one both survive the merge
    expect(classes.filter(name => name.startsWith('[--px:--spacing('))).toHaveLength(1)
    expect(classes).toContain('supports-[(height:1cap)_and_(height:1lh)]:[--px:calc(var(--py)_+_(1lh_-_1cap)_/_2)]')
    expect(classes.some(name => name.startsWith('supports-[height:1lh]:[--ui-badge-radius:'))).toBe(true)
    expect(wrapper.get('[data-slot="leadingIcon"]').classes()).toContain('size-(--ui-control-icon-size)')
    expect(wrapper.get('[data-slot="trailingIcon"]').classes()).toContain('size-(--ui-control-icon-size)')
  })

  it.each([['xs', 'sm'], ['sm', 'sm'], ['md', 'md'], ['lg', 'md'], ['xl', 'md']])('keeps the upstream corner as the fallback at size %s', async (size, radius) => {
    const wrapper = await mountSuspended(Badge, { props: { label: 'Badge', size: size as any } })

    const fallbacks = wrapper.classes().filter(name => name.startsWith('[--ui-badge-radius:'))
    expect(fallbacks).toEqual([`[--ui-badge-radius:var(--radius-${radius})]`])
  })

  it.each([['xs', 4], ['sm', 4], ['md', 4], ['lg', 5], ['xl', 5]])('sizes the avatar to the line height at size %s, upstream size as the fallback', async (size, spacing) => {
    const wrapper = await mountSuspended(Badge, { props: { label: 'Badge', size: size as any, avatar: { src: 'https://github.com/benjamincanac.png' } } })

    const classes = wrapper.get('[data-slot="leadingAvatar"]').classes()
    expect(classes).toContain('size-(--ui-badge-avatar-size)')
    expect(classes).toContain('supports-[height:1lh]:[--ui-badge-avatar-size:1lh]')
    expect(classes).toContain(`[--ui-badge-avatar-size:--spacing(${spacing})]`)
    expect(classes.filter(name => /^size-\d/.test(name))).toEqual([])
  })

  it.each([['xs', 2.5, 0.5], ['sm', 2.5, 0.5], ['md', 3.5, 0.5], ['lg', 4, 1], ['xl', 5, 1]])('keeps the trimmed icon size as the fallback at size %s', async (size, spacing, trim) => {
    const wrapper = await mountSuspended(Badge, { props: { label: 'Badge', size: size as any, icon: 'i-lucide-rocket' } })
    const classes = wrapper.classes()

    expect(classes).toContain(`[--ui-control-icon-size:--spacing(${spacing})]`)
    expect(classes).toContain(`[--ui-control-icon-trim:--spacing(${trim})]`)
    expect(wrapper.get('[data-slot="leadingIcon"]').classes()).toContain('supports-[height:1lh]:[--ui-control-icon-size:calc(1lh_-_var(--ui-control-icon-trim,0px))]')
  })

  it('lets a `ui.leadingIcon` size replace the derived icon size', async () => {
    const wrapper = await mountSuspended(Badge, { props: { label: 'Badge', icon: 'i-lucide-rocket', ui: { leadingIcon: 'size-3' } } })

    const classes = wrapper.get('[data-slot="leadingIcon"]').classes()
    expect(classes).toContain('size-3')
    expect(classes).not.toContain('size-(--ui-control-icon-size)')
  })

  it.each([['ms-0'], ['ms-4']])('lets a `ui.leadingIcon` margin `%s` replace the icon pull-in', async (margin) => {
    const wrapper = await mountSuspended(Badge, { props: { label: 'Badge', icon: 'i-lucide-rocket', ui: { leadingIcon: margin } } })

    const classes = wrapper.get('[data-slot="leadingIcon"]').classes()
    expect(classes.filter(name => /(?:^|:)ms-/.test(name))).toEqual([margin])
  })

  it('lets a `ui.trailingIcon` margin replace the icon pull-in', async () => {
    const wrapper = await mountSuspended(Badge, { props: { label: 'Badge', trailingIcon: 'i-lucide-arrow-right', ui: { trailingIcon: 'me-0' } } })

    const classes = wrapper.get('[data-slot="trailingIcon"]').classes()
    expect(classes.filter(name => /(?:^|:)me-/.test(name))).toEqual(['me-0'])
  })

  it('uses the block padding plus half the icon trim inline when square', async () => {
    const wrapper = await mountSuspended(Badge, { props: { icon: 'i-lucide-rocket', square: true } })

    const classes = wrapper.classes()
    expect(classes).toContain('[--px:calc(var(--py)_+_var(--ui-control-icon-trim,0px)_/_2)]')
    expect(classes).toContain('supports-[(height:1cap)_and_(height:1lh)]:[--px:calc(var(--py)_+_var(--ui-control-icon-trim,0px)_/_2)]')
    expect(classes.some(name => name.startsWith('[--px:--spacing('))).toBe(false)
  })

  it('lets a consumer `rounded-*` class replace the derived radius', async () => {
    const wrapper = await mountSuspended(Badge, { props: { label: 'Badge', class: 'rounded-full' } })

    const classes = wrapper.classes()
    expect(classes).toContain('rounded-full')
    expect(classes).not.toContain('rounded-(--ui-badge-radius)')
  })

  it('lets a `ui.base` padding replace the derived padding', async () => {
    const wrapper = await mountSuspended(Badge, { props: { label: 'Badge', ui: { base: 'px-4' } } })

    const classes = wrapper.classes()
    expect(classes).toContain('px-4')
    expect(classes).not.toContain('px-(--px)')
  })
})

describe('Badge control shadow', () => {
  it.each(['outline', 'subtle'])('draws the neutral %s edge with the control shadow, without a hover state', async (variant) => {
    const wrapper = await mountSuspended(Badge, { props: { label: 'Badge', color: 'neutral', variant: variant as any } })

    const classes = wrapper.classes()
    expect(classes).toEqual(expect.arrayContaining(['ring', 'ring-inset', 'ring-transparent', 'shadow-(--ui-shadow-control)']))
    expect(classes).not.toContain('ring-accented')
    expect(classes.some(name => name.includes('shadow-(--ui-shadow-control-hover)'))).toBe(false)
  })

  it.each([
    ['class', { class: 'ring-error shadow-none' }],
    ['ui.base', { ui: { base: 'ring-error shadow-none' } }]
  ])('lets a consumer `ring-*` / `shadow-none` through `%s` replace the control edge', async (_, override) => {
    const wrapper = await mountSuspended(Badge, { props: { label: 'Badge', color: 'neutral', variant: 'outline', ...override } as any })

    const classes = wrapper.classes()
    expect(classes).toContain('ring-error')
    expect(classes).toContain('shadow-none')
    expect(classes).not.toContain('ring-transparent')
    expect(classes).not.toContain('shadow-(--ui-shadow-control)')
  })
})

describe('Badge colored control edge', () => {
  it.each([
    ['primary', 'outline', '50'],
    ['error', 'outline', '50'],
    ['primary', 'subtle', '25'],
    ['error', 'subtle', '25']
  ])('draws the %s %s edge as the control shadow in its color, without a hover state', async (color, variant, strength) => {
    const wrapper = await mountSuspended(Badge, { props: { label: 'Badge', color: color as any, variant: variant as any } })

    const classes = wrapper.classes()
    expect(classes).toEqual(expect.arrayContaining(['ring', 'ring-inset', 'ring-transparent', `control-edge-${color}/${strength}`, 'shadow-(--ui-control-edge-shadow)']))
    expect(classes).not.toContain(`ring-${color}/${strength}`)
    expect(classes.some(name => name.includes('shadow-(--ui-control-edge-shadow-hover)'))).toBe(false)
  })

  it.each([
    ['outline', 'bg-(--ui-control-fill-base)'],
    ['subtle', 'control-fill-primary/10']
  ])('paints the colored %s fill over the group background', async (variant, fill) => {
    const wrapper = await mountSuspended(Badge, { props: { label: 'Badge', color: 'primary', variant: variant as any } })

    const classes = wrapper.classes()
    expect(classes).toContain(fill)
    expect(classes).not.toContain('bg-primary/10')
  })

  it.each([
    ['class', { class: 'ring-info shadow-none' }],
    ['ui.base', { ui: { base: 'ring-info shadow-none' } }]
  ])('lets a consumer `ring-*` / `shadow-none` through `%s` replace the colored edge', async (_, override) => {
    const wrapper = await mountSuspended(Badge, { props: { label: 'Badge', color: 'primary', variant: 'subtle', ...override } as any })

    const classes = wrapper.classes()
    expect(classes).toEqual(expect.arrayContaining(['ring-info', 'shadow-none']))
    expect(classes).not.toContain('ring-transparent')
    expect(classes).not.toContain('shadow-(--ui-control-edge-shadow)')
  })
})
