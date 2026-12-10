import { describe, it, expect, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { flushPromises } from '@vue/test-utils'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ConfirmationModal from '../../src/runtime/components/ConfirmationModal.vue'
import { renderEach } from '../component-render'

describe('ConfirmationModal', () => {
  const props = { open: true, portal: false, title: 'Title', description: 'Description' }
  const primary = { label: 'Confirm' }
  const secondary = { label: 'Cancel' }
  const tertiary = { label: 'Learn more' }

  renderEach(ConfirmationModal, [
    // Props
    ['with title and description', { props }],
    ['with body', { props: { ...props, body: 'Body' } }],
    ['with primary', { props: { ...props, primary } }],
    ['with primary and secondary', { props: { ...props, primary, secondary } }],
    ['with primary, secondary and tertiary', { props: { ...props, body: 'Body', primary, secondary, tertiary } }],
    ['with tertiary only', { props: { ...props, tertiary } }],
    ['with color error', { props: { ...props, color: 'error' as const, primary, secondary } }],
    ['with loading', { props: { ...props, loading: true, primary, secondary, tertiary } }],
    ['with divider', { props: { ...props, divider: true, body: 'Body', primary } }],
    ['without close', { props: { ...props, close: false, primary } }],
    ['with class', { props: { ...props, class: 'bg-elevated' } }],
    ['with ui', { props: { ...props, primary, ui: { actions: 'gap-4', primary: 'font-bold' } } }],
    // Slots
    ['with default slot', { props, slots: { default: () => 'Default slot' } }],
    ['with title slot', { props, slots: { title: () => 'Title slot' } }],
    ['with description slot', { props, slots: { description: () => 'Description slot' } }],
    ['with body slot', { props, slots: { body: () => 'Body slot' } }]
  ])

  it('renders the tertiary button before the actions, and the secondary before the primary', async () => {
    const wrapper = await mountSuspended(ConfirmationModal, { props: { ...props, primary, secondary, tertiary } })

    const footer = wrapper.get('[data-slot="footer"]')
    expect(footer.findAll('button').map(button => button.attributes('data-slot'))).toEqual(['tertiary', 'secondary', 'primary'])
    expect(wrapper.get('[data-slot="actions"]').classes()).toEqual(expect.arrayContaining(['ms-auto', 'justify-end']))
    expect(wrapper.get('[data-slot="actions"]').findAll('button')).toHaveLength(2)
  })

  it('renders no footer without buttons', async () => {
    const wrapper = await mountSuspended(ConfirmationModal, { props })

    expect(wrapper.find('[data-slot="footer"]').exists()).toBe(false)
  })

  it.each(['primary', 'secondary', 'tertiary'] as const)('emits %s and close with the action on click', async (action) => {
    const wrapper = await mountSuspended(ConfirmationModal, { props: { ...props, primary, secondary, tertiary } })

    await wrapper.get(`[data-slot="${action}"]`).trigger('click')
    await flushPromises()

    expect(wrapper.emitted(action)).toHaveLength(1)
    expect(wrapper.emitted('close')).toEqual([[action]])
    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })

  it('waits for an async onClick, showing the button as loading and disabling the others', async () => {
    let resolve!: () => void
    const onClick = vi.fn(() => new Promise<void>(r => resolve = r))
    const wrapper = await mountSuspended(ConfirmationModal, { props: { ...props, primary: { ...primary, onClick }, secondary, tertiary } })

    await wrapper.get('[data-slot="primary"]').trigger('click')

    expect(onClick).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('close')).toBeUndefined()
    expect(wrapper.get('[data-slot="secondary"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-slot="tertiary"]').attributes('disabled')).toBeDefined()

    await wrapper.get('[data-slot="secondary"]').trigger('click')
    expect(wrapper.emitted('secondary')).toBeUndefined()

    resolve()
    await flushPromises()

    expect(wrapper.emitted('primary')).toHaveLength(1)
    expect(wrapper.emitted('close')).toEqual([['primary']])
  })

  it('stays open when onClick rejects', async () => {
    const error = new Error('failed')
    const handler = vi.fn()
    const wrapper = await mountSuspended(ConfirmationModal, {
      props: { ...props, primary: { ...primary, onClick: () => Promise.reject(error) }, secondary },
      global: { config: { errorHandler: handler } }
    })

    await wrapper.get('[data-slot="primary"]').trigger('click')
    await flushPromises()

    expect(wrapper.emitted('close')).toBeUndefined()
    expect(wrapper.get('[data-slot="secondary"]').attributes('disabled')).toBeUndefined()
  })

  it('disables the other buttons with loading', async () => {
    const wrapper = await mountSuspended(ConfirmationModal, { props: { ...props, loading: true, primary, secondary, tertiary } })

    expect(wrapper.get('[data-slot="primary"]').find('[data-slot="leadingIcon"]').exists()).toBe(true)
    expect(wrapper.get('[data-slot="secondary"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-slot="secondary"]').find('[data-slot="leadingIcon"]').exists()).toBe(false)
    expect(wrapper.get('[data-slot="tertiary"]').attributes('disabled')).toBeDefined()

    await wrapper.get('[data-slot="primary"]').trigger('click')
    await flushPromises()
    expect(wrapper.emitted('close')).toBeUndefined()
  })

  it('uses the color on the primary button only', async () => {
    const wrapper = await mountSuspended(ConfirmationModal, { props: { ...props, color: 'error', primary, secondary } })

    expect(wrapper.get('[data-slot="primary"]').classes().some(c => c.includes('error'))).toBe(true)
    expect(wrapper.get('[data-slot="secondary"]').classes().some(c => c.includes('error'))).toBe(false)
  })

  it('is narrower than the Modal and lets ui.content win', async () => {
    const wrapper = await mountSuspended(ConfirmationModal, { props })
    expect(wrapper.get('[data-slot="content"]').classes()).toContain('sm:max-w-md')

    const custom = await mountSuspended(ConfirmationModal, { props: { ...props, ui: { content: 'sm:max-w-xl' } } })
    expect(custom.get('[data-slot="content"]').classes()).toContain('sm:max-w-xl')
    expect(custom.get('[data-slot="content"]').classes()).not.toContain('sm:max-w-md')
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(ConfirmationModal, {
      props: { ...props, body: 'Body', primary, secondary, tertiary }
    })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })
})
