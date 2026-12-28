import { describe, it, expect } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { renderEach } from '../component-render'
import Card from '../../src/runtime/components/Card.vue'
import theme from '#build/ui/card'

describe('Card', () => {
  const variants = Object.keys(theme.variants.variant) as any

  // A neighbour whose own padding was removed leaves the gap to this section
  const afterHeader = '[[data-slot=header]:not([class~=p-0],[class~=pb-0],[class~=sr-only],[class~=hidden])+&]'
  const beforeFooter = '[&:has(+[data-slot=footer]:not([class~=p-0],[class~=pt-0],[class~=sr-only],[class~=hidden]))]'

  renderEach(Card, [
    // Props
    ['with as', { props: { as: 'section' } }],
    ['with as object', { props: { title: 'Title', as: { root: 'section', title: 'h3' } } }],
    ['with title', { props: { title: 'Title' } }],
    ['with description', { props: { description: 'Description' } }],
    ['with title and description', { props: { title: 'Title', description: 'Description' } }],
    ...variants.map((variant: string) => [`with variant ${variant}`, { props: { variant } }]),
    ['with divider', { props: { divider: true, title: 'Title' }, slots: { default: () => 'Body', footer: () => 'Footer' } }],
    ['with class', { props: { class: 'rounded-xl' } }],
    ['with ui', { props: { ui: { body: 'font-bold' } } }],
    // Slots
    ['with default slot', { slots: { default: () => 'Default slot' } }],
    ['with header slot', { slots: { header: () => 'Header slot' } }],
    ['with title slot', { slots: { title: () => 'Title slot' } }],
    ['with description slot', { slots: { description: () => 'Description slot' } }],
    ['with footer slot', { slots: { footer: () => 'Footer slot' } }]
  ])

  it('lets a consumer surface win over the shaded surface in every color mode', async () => {
    const wrapper = await mountSuspended(Card, { props: { class: 'bg-accented shadow-lg' } })
    const classes: string[] = wrapper.element.className.split(' ')

    expect(classes.filter(c => /^(?:dark:)?bg-/.test(c))).toEqual(['bg-accented'])
    expect(classes.filter(c => /^(?:dark:)?(?:shadow|ring)(?:-|$)/.test(c))).toEqual(['shadow-lg'])
  })

  it.each(['solid', 'outline', 'soft', 'subtle', 'shaded'] as const)('collapses the padding between adjacent sections in the %s variant', async (variant) => {
    const wrapper = await mountSuspended(Card, {
      props: { variant, title: 'Title' },
      slots: { default: () => 'Body', footer: () => 'Footer' }
    })

    expect(wrapper.classes()).not.toContain('divide-y')
    expect(wrapper.find('[data-slot=body]').classes()).toEqual(expect.arrayContaining([`${afterHeader}:pt-0`, `${beforeFooter}:pb-0`]))
    expect(wrapper.find('[data-slot=footer]').classes()).toContain(`${afterHeader}:pt-0`)
  })

  it('draws a divider and keeps the padding around it with divider', async () => {
    const wrapper = await mountSuspended(Card, {
      props: { divider: true, title: 'Title' },
      slots: { default: () => 'Body', footer: () => 'Footer' }
    })

    expect(wrapper.classes()).toContain('divide-y')
    expect(wrapper.find('[data-slot=body]').classes()).not.toContain(`${afterHeader}:pt-0`)
    expect(wrapper.find('[data-slot=footer]').classes()).not.toContain(`${afterHeader}:pt-0`)
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(Card)

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  describe('image outline', () => {
    it('outlines images in pure black and white', async () => {
      const wrapper = await mountSuspended(Card)
      const classes: string[] = wrapper.element.className.split(' ')

      expect(classes).toEqual(expect.arrayContaining(['[&_img]:outline', '[&_img]:-outline-offset-1', '[&_img]:outline-black/10', 'dark:[&_img]:outline-white/10']))
      expect(classes.filter(c => c.includes('--ui-text-highlighted'))).toEqual([])
    })

    it('lets a consumer image outline win in every color mode', async () => {
      const wrapper = await mountSuspended(Card, { props: { class: '[&_img]:outline-primary dark:[&_img]:outline-primary' } })
      const classes: string[] = wrapper.element.className.split(' ')

      expect(classes.filter(c => /outline-(?:black|white)/.test(c))).toEqual([])
      expect(classes).toContain('[&_img]:outline-primary')
    })
  })

  describe('text wrapping', () => {
    const wrapClasses = (classes: string[]) => classes.filter(c => /^text-(?:wrap|nowrap|balance|pretty)$/.test(c))

    it('balances the title and keeps orphans out of the description', async () => {
      const wrapper = await mountSuspended(Card, { props: { title: 'Title', description: 'Description' } })

      expect(wrapClasses(wrapper.find('[data-slot="title"]').classes())).toEqual(['text-balance'])
      expect(wrapClasses(wrapper.find('[data-slot="description"]').classes())).toEqual(['text-pretty'])
    })

    it('lets a consumer ui.title and ui.description win', async () => {
      const wrapper = await mountSuspended(Card, { props: { title: 'Title', description: 'Description', ui: { title: 'text-pretty text-lg', description: 'text-balance' } } })

      expect(wrapClasses(wrapper.find('[data-slot="title"]').classes())).toEqual(['text-pretty'])
      expect(wrapper.find('[data-slot="title"]').classes()).toContain('text-lg')
      expect(wrapClasses(wrapper.find('[data-slot="description"]').classes())).toEqual(['text-balance'])
    })
  })
})
