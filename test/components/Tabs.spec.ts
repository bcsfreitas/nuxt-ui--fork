import { describe, it, expect } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { renderEach } from '../component-render'
import Tabs from '../../src/runtime/components/Tabs.vue'
import theme from '#build/ui/tabs'

describe('Tabs', () => {
  const variants = Object.keys(theme.variants.variant) as any
  const sizes = Object.keys(theme.variants.size) as any

  const items = [{
    label: 'Tab1',
    avatar: {
      src: 'https://github.com/benjamincanac.png',
      alt: 'Benjamín Canac'
    },
    content: 'This is the content shown for Tab1'
  }, {
    label: 'Tab2',
    icon: 'i-lucide-user',
    content: 'And, this is the content for Tab2'
  }, {
    label: 'Tab3',
    icon: 'i-lucide-bell',
    content: 'Finally, this is the content for Tab3',
    slot: 'custom',
    badge: 'badge'
  }]

  const props = { items }

  renderEach(Tabs, [
    // Props
    ['with items', { props }],
    ['with modelValue', { props: { ...props, modelValue: '1' } }],
    ['with defaultValue', { props: { ...props, defaultValue: '1' } }],
    ['with valueKey', { props: { ...props, valueKey: 'label', defaultValue: 'Tab1' } }],
    ['with labelKey', { props: { ...props, labelKey: 'icon' } }],
    ['with orientation vertical', { props: { ...props, orientation: 'vertical' } }],
    ...sizes.map((size: string) => [`with size ${size}`, { props: { ...props, size } }]),
    ...variants.map((variant: string) => [`with primary variant ${variant}`, { props: { ...props, variant } }]),
    ...variants.map((variant: string) => [`with neutral variant ${variant}`, { props: { ...props, variant, color: 'neutral' } }]),
    ['without content', { props: { ...props, content: false } }],
    ['with unmountOnHide', { props: { ...props, unmountOnHide: false } }],
    ['with as', { props: { ...props, as: 'section' } }],
    ['with class', { props: { ...props, class: 'w-96' } }],
    ['with ui', { props: { ...props, ui: { content: 'w-full ring ring-default' } } }],
    // Slots
    ['with leading slot', { props, slots: { leading: () => 'Leading slot' } }],
    ['with default slot', { props, slots: { default: () => 'Default slot' } }],
    ['with trailing slot', { props, slots: { trailing: () => 'Trailing slot' } }],
    ['with content slot', { props, slots: { content: () => 'Content slot' } }],
    ['with custom slot', { props, slots: { custom: () => 'Custom slot' } }]
  ])

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(Tabs, {
      props: {
        items,
        modelValue: '0'
      }
    })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  it.each(sizes as string[])('gives the pill list a background with an inset shadow at size %s', async (size) => {
    const wrapper = await mountSuspended(Tabs, { props: { ...props, variant: 'pill', size: size as any } })
    const classes = wrapper.find('[data-slot="list"]').classes()

    expect(classes).toEqual(expect.arrayContaining(['bg-elevated', `inset-shadow-tabs-${size}`]))
    expect(classes).not.toContain('ring')
  })

  it('hides the pill list background when background is false', async () => {
    const wrapper = await mountSuspended(Tabs, { props: { ...props, variant: 'pill', background: false } })
    const classes = wrapper.find('[data-slot="list"]').classes()

    expect(classes).not.toContain('bg-elevated')
    expect(classes.some(name => name.startsWith('inset-shadow-'))).toBe(false)
  })

  it('keeps the link list without the pill background', async () => {
    const wrapper = await mountSuspended(Tabs, { props: { ...props, variant: 'link' } })
    const classes = wrapper.find('[data-slot="list"]').classes()

    expect(classes).not.toContain('bg-elevated')
    expect(classes.some(name => name.startsWith('inset-shadow-'))).toBe(false)
  })

  it('lets ui.list remove the pill inset shadow', async () => {
    const wrapper = await mountSuspended(Tabs, { props: { ...props, variant: 'pill', ui: { list: 'inset-shadow-none' } } })
    const classes = wrapper.find('[data-slot="list"]').classes()

    expect(classes).toContain('inset-shadow-none')
    expect(classes).not.toContain('inset-shadow-tabs-lg')
  })

  it.each(['pill', 'link'].flatMap(variant => (sizes as string[]).map(size => [variant, size])))('gives %s triggers the Button corner at size %s', async (variant, size) => {
    const wrapper = await mountSuspended(Tabs, { props: { ...props, variant: variant as any, size: size as any } })
    const list = wrapper.get('[data-slot="list"]').classes()
    const trigger = wrapper.findAll('[data-slot="trigger"]')[1]!
    const classes = trigger.classes()

    expect(list.some(name => name.startsWith('[--py:'))).toBe(true)
    expect(list.some(name => name.startsWith('supports-[height:1lh]:[--ui-tabs-trigger-radius:'))).toBe(true)
    expect(classes).toContain('py-(--py)')
    expect(classes).toContain('px-(--px)')
    expect(classes).toContain('rounded-(--ui-tabs-trigger-radius)')
    expect(trigger.get('[data-slot="leadingIcon"]').classes()).toContain('size-(--ui-control-icon-size)')
  })

  it.each(sizes as string[])('wraps the pill list concentrically around the trigger corner at size %s', async (size) => {
    const wrapper = await mountSuspended(Tabs, { props: { ...props, variant: 'pill', size: size as any } })
    const list = wrapper.get('[data-slot="list"]').classes()

    expect(list).toContain('rounded-(--ui-tabs-list-radius)')
    expect(list).toContain('[--ui-tabs-list-radius:min(var(--ui-radius)_*_100,_var(--ui-tabs-trigger-radius)_+_var(--ui-tabs-list-p))]')
    expect(list.some(name => name.startsWith('[--ui-tabs-list-p:'))).toBe(true)
  })

  it.each([['xs', 3.5, 0.5], ['sm', 3.5, 0.5], ['md', 4, 1], ['lg', 4, 1], ['xl', 5, 1]])('keeps the trimmed icon size as the fallback at size %s', async (size, spacing, trim) => {
    const wrapper = await mountSuspended(Tabs, { props: { ...props, size: size as any } })
    const trigger = wrapper.findAll('[data-slot="trigger"]')[1]!
    const classes = trigger.classes()

    expect(classes).toContain(`[--ui-control-icon-size:--spacing(${spacing})]`)
    expect(classes).toContain(`[--ui-control-icon-trim:--spacing(${trim})]`)
    expect(trigger.get('[data-slot="leadingIcon"]').classes()).toContain('supports-[height:1lh]:[--ui-control-icon-size:calc(1lh_-_var(--ui-control-icon-trim,0px))]')
  })

  it('lets a `ui.leadingIcon` size replace the derived icon size', async () => {
    const wrapper = await mountSuspended(Tabs, { props: { ...props, ui: { leadingIcon: 'size-3' } } })
    const classes = wrapper.findAll('[data-slot="trigger"]')[1]!.get('[data-slot="leadingIcon"]').classes()

    expect(classes).toContain('size-3')
    expect(classes).not.toContain('size-(--ui-control-icon-size)')
  })

  it.each([['ms-0'], ['ms-4']])('lets a `ui.leadingIcon` margin `%s` replace the icon pull-in', async (margin) => {
    const wrapper = await mountSuspended(Tabs, { props: { ...props, ui: { leadingIcon: margin } } })
    const classes = wrapper.findAll('[data-slot="trigger"]')[1]!.get('[data-slot="leadingIcon"]').classes()

    expect(classes.filter(name => /(?:^|:)ms-/.test(name))).toEqual([margin])
  })

  it('lets a consumer `rounded-*` trigger class replace the derived radius', async () => {
    const wrapper = await mountSuspended(Tabs, { props: { ...props, variant: 'link', ui: { trigger: 'rounded-full' } } })
    const classes = wrapper.find('[data-slot="trigger"]').classes()

    expect(classes).toContain('rounded-full')
    expect(classes).not.toContain('rounded-(--ui-tabs-trigger-radius)')
  })

  it('lets a `ui.trigger` padding replace the derived padding', async () => {
    const wrapper = await mountSuspended(Tabs, { props: { ...props, variant: 'link', ui: { trigger: 'px-4' } } })
    const classes = wrapper.find('[data-slot="trigger"]').classes()

    expect(classes).toContain('px-4')
    expect(classes).not.toContain('px-(--px)')
  })
})
