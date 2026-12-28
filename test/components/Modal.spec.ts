import { describe, it, expect } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { renderEach } from '../component-render'
import Modal from '../../src/runtime/components/Modal.vue'

describe('Modal', () => {
  const props = { open: true, portal: false }

  // A neighbour whose own padding was removed leaves the gap to this section
  const afterHeader = '[[data-slot=header]:not([class~=p-0],[class~=pb-0],[class~=sr-only],[class~=hidden])+&]'
  const beforeFooter = '[&:has(+[data-slot=footer]:not([class~=p-0],[class~=pt-0],[class~=sr-only],[class~=hidden]))]'

  renderEach(Modal, [
    // Props
    ['with open', { props }],
    ['with title', { props: { ...props, title: 'Title' } }],
    ['with description', { props: { ...props, title: 'Title', description: 'Description' } }],
    ['with fullscreen', { props: { ...props, fullscreen: true, title: 'Title', description: 'Description' } }],
    ['without overlay', { props: { ...props, overlay: false, title: 'Title', description: 'Description' } }],
    ['without transition', { props: { ...props, transition: false, title: 'Title', description: 'Description' } }],
    ['with scrollable', { props: { ...props, scrollable: true, title: 'Title', description: 'Description' } }],
    ['with scrollable and fullscreen', { props: { ...props, scrollable: true, fullscreen: true, title: 'Title', description: 'Description' } }],
    ['with scrollable and without overlay', { props: { ...props, scrollable: true, overlay: false, title: 'Title', description: 'Description' } }],
    ['without close', { props: { ...props, close: false, title: 'Title', description: 'Description' } }],
    ['with divider', { props: { ...props, divider: true, title: 'Title' }, slots: { body: () => 'Body', footer: () => 'Footer' } }],
    ['with closeIcon', { props: { ...props, closeIcon: 'i-lucide-trash' } }],
    ['with class', { props: { ...props, class: 'bg-elevated' } }],
    ['with ui', { props: { ...props, ui: { close: 'end-2' } } }],
    // Slots
    ['with default slot', { props, slots: { default: () => 'Default slot' } }],
    ['with content slot', { props, slots: { content: () => 'Content slot' } }],
    ['with header slot', { props, slots: { header: () => 'Header slot' } }],
    ['with title slot', { props, slots: { title: () => 'Title slot' } }],
    ['with description slot', { props, slots: { description: () => 'Description slot' } }],
    ['with actions slot', { props, slots: { actions: () => 'Actions slot' } }],
    ['with close slot', { props, slots: { close: () => 'Close slot' } }],
    ['with body slot', { props, slots: { body: () => 'Body slot' } }],
    ['with footer slot', { props, slots: { footer: () => 'Footer slot' } }]
  ])

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(Modal, {
      props: {
        open: true,
        portal: false,
        title: 'Modal Title',
        description: 'This is a modal description'
      }
    })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  it('collapses the padding between adjacent sections by default', async () => {
    const wrapper = await mountSuspended(Modal, {
      props: { ...props, title: 'Title' },
      slots: { body: () => 'Body', footer: () => 'Footer' }
    })

    expect(wrapper.find('[data-slot=content]').classes()).not.toContain('divide-y')
    expect(wrapper.find('[data-slot=body]').classes()).toEqual(expect.arrayContaining([`${afterHeader}:pt-1`, `${afterHeader}:-mt-1`, `${beforeFooter}:pb-1`, `${beforeFooter}:-mb-1`]))
    expect(wrapper.find('[data-slot=footer]').classes()).toContain(`${afterHeader}:pt-0`)
  })

  it('draws a divider and keeps the padding around it with divider', async () => {
    const wrapper = await mountSuspended(Modal, {
      props: { ...props, divider: true, title: 'Title' },
      slots: { body: () => 'Body', footer: () => 'Footer' }
    })

    expect(wrapper.find('[data-slot=content]').classes()).toContain('divide-y')
    expect(wrapper.find('[data-slot=body]').classes()).not.toContain(`${afterHeader}:pt-1`)
    expect(wrapper.find('[data-slot=footer]').classes()).not.toContain(`${afterHeader}:pt-0`)
  })

  describe('SSR', () => {
    const TITLE = 'SSR Modal Content'

    // `renderToString` reproduces the `useMounted()` gate in reka's `Teleport`
    // (false on the server), so this asserts the real server-rendered output.
    async function renderSSR(props: Record<string, any>) {
      const ctx: Record<string, any> = {}
      const html = await renderToString(createSSRApp(() => h(Modal as any, props)), ctx)
      return html + JSON.stringify(ctx.teleports ?? {})
    }

    it('does not render content during SSR by default', async () => {
      expect(await renderSSR({ open: true, portal: false, title: TITLE })).not.toContain(TITLE)
    })

    it('renders an open modal during SSR when unmountOnHide is false and portal is disabled', async () => {
      expect(await renderSSR({ open: true, portal: false, unmountOnHide: false, title: TITLE })).toContain(TITLE)
    })

    it('keeps a closed modal in the SSR output when unmountOnHide is false (SEO)', async () => {
      expect(await renderSSR({ open: false, portal: false, unmountOnHide: false, title: TITLE })).toContain(TITLE)
    })

    it('does not force content into SSR when the portal is enabled', async () => {
      expect(await renderSSR({ open: true, unmountOnHide: false, title: TITLE })).not.toContain(TITLE)
    })
  })

  describe('text wrapping', () => {
    const wrapClasses = (classes: string[]) => classes.filter(c => /^text-(?:wrap|nowrap|balance|pretty)$/.test(c))

    it('balances the title and keeps orphans out of the description', async () => {
      const wrapper = await mountSuspended(Modal, { props: { open: true, portal: false, title: 'Title', description: 'Description' } })

      expect(wrapClasses(wrapper.find('[data-slot="title"]').classes())).toEqual(['text-balance'])
      expect(wrapClasses(wrapper.find('[data-slot="description"]').classes())).toEqual(['text-pretty'])
    })

    it('lets a consumer ui.title and ui.description win', async () => {
      const wrapper = await mountSuspended(Modal, { props: { open: true, portal: false, title: 'Title', description: 'Description', ui: { title: 'text-pretty text-lg', description: 'text-balance' } } })

      expect(wrapClasses(wrapper.find('[data-slot="title"]').classes())).toEqual(['text-pretty'])
      expect(wrapper.find('[data-slot="title"]').classes()).toContain('text-lg')
      expect(wrapClasses(wrapper.find('[data-slot="description"]').classes())).toEqual(['text-balance'])
    })
  })
})

describe('Modal softer exits', () => {
  const props = { open: true, portal: false }

  it('closes in 150ms and opens in 200ms, both ease-out', async () => {
    const wrapper = await mountSuspended(Modal, { props })

    expect(wrapper.get('[data-slot="overlay"]').classes()).toEqual(expect.arrayContaining([
      'data-[state=open]:animate-[fade-in_200ms_var(--ease-out)]',
      'data-[state=closed]:animate-[fade-out_150ms_var(--ease-out)]'
    ]))
    expect(wrapper.get('[data-slot="content"]').classes()).toEqual(expect.arrayContaining([
      'data-[state=open]:animate-[scale-in_200ms_var(--ease-out)]',
      'data-[state=closed]:animate-[scale-out_150ms_var(--ease-out)]'
    ]))
  })

  it('lets a consumer exit animation win', async () => {
    const wrapper = await mountSuspended(Modal, { props: { ...props, ui: { overlay: 'data-[state=closed]:animate-[fade-out_300ms_linear]', content: 'data-[state=closed]:animate-none' } } })

    const overlay = wrapper.get('[data-slot="overlay"]').classes().filter(c => c.startsWith('data-[state=closed]:animate-'))
    const content = wrapper.get('[data-slot="content"]').classes().filter(c => c.startsWith('data-[state=closed]:animate-'))
    expect(overlay).toEqual(['data-[state=closed]:animate-[fade-out_300ms_linear]'])
    expect(content).toEqual(['data-[state=closed]:animate-none'])
  })
})
