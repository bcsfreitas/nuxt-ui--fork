import { ref, onErrorCaptured } from 'vue'
import { describe, it, expect, test, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { renderEach } from '../component-render'
import Button from '../../src/runtime/components/Button.vue'
import theme from '#build/ui/button'
import { UForm } from '#components'

describe('Button', () => {
  const sizes = Object.keys(theme.variants.size) as any
  const variants = Object.keys(theme.variants.variant) as any

  renderEach(Button, [
    // Props
    ['with label', { props: { label: 'Button' } }],
    ...sizes.map((size: string) => [`with size ${size}`, { props: { label: 'Button', size } }]),
    ...variants.map((variant: string) => [`with primary variant ${variant}`, { props: { label: 'Button', variant } }]),
    ...variants.map((variant: string) => [`with neutral variant ${variant}`, { props: { label: 'Button', variant, color: 'neutral' } }]),
    ...variants.map((activeVariant: string) => [`with active variant ${activeVariant}`, { props: { label: 'Button', active: true, activeVariant } }]),
    ['with icon', { props: { icon: 'i-lucide-rocket' } }],
    ['with leading and icon', { props: { leading: true, icon: 'i-lucide-arrow-left' } }],
    ['with leadingIcon', { props: { leadingIcon: 'i-lucide-arrow-left' } }],
    ['with trailing and icon', { props: { trailing: true, icon: 'i-lucide-arrow-right' } }],
    ['with trailingIcon', { props: { trailingIcon: 'i-lucide-arrow-right' } }],
    ['with avatar', { props: { avatar: { src: 'https://github.com/benjamincanac.png' } } }],
    ['with avatar and leadingIcon', { props: { avatar: { src: 'https://github.com/benjamincanac.png' }, leadingIcon: 'i-lucide-arrow-left' } }],
    ['with avatar and trailingIcon', { props: { avatar: { src: 'https://github.com/benjamincanac.png' }, trailingIcon: 'i-lucide-arrow-right' } }],
    ['with loading', { props: { loading: true } }],
    ['with loading and avatar', { props: { loading: true, avatar: { src: 'https://github.com/benjamincanac.png' } } }],
    ['with loading trailing', { props: { loading: true, trailing: true } }],
    ['with loading trailing and avatar', { props: { loading: true, trailing: true, avatar: { src: 'https://github.com/benjamincanac.png' } } }],
    ['with loadingIcon', { props: { loading: true, loadingIcon: 'i-lucide-loader' } }],
    ['with disabled', { props: { label: 'Button', disabled: true } }],
    ['with disabled and with link', { props: { label: 'Button', disabled: true, to: '/link' } }],
    ['with block', { props: { label: 'Button', block: true } }],
    ['with square', { props: { label: 'Button', square: true } }],
    ['with as', { props: { label: 'Button', as: 'div' } }],
    ['with class', { props: { label: 'Button', class: 'rounded-full font-bold' } }],
    ['with activeClass', { props: { label: 'Button', active: true, activeClass: 'font-bold' } }],
    ['with inactiveClass', { props: { label: 'Button', active: false, inactiveClass: 'font-light' } }],
    ['with ui', { props: { label: 'Button', ui: { label: 'font-bold' } } }],
    // Slots
    ['with default slot', { slots: { default: () => 'Default slot' } }],
    ['with leading slot', { slots: { leading: () => 'Leading slot' } }],
    ['with trailing slot', { slots: { trailing: () => 'Trailing slot' } }]
  ])

  test('with loading-auto works', async () => {
    let resolve: any | null = null
    const wrapper = await mountSuspended({
      components: { Button },
      setup() {
        function onClick() {
          return new Promise(res => resolve = res)
        }

        return { onClick }
      },
      template: `
        <Button loading-auto @click="onClick"> Click </Button>
      `
    })

    const button = wrapper.find('button')
    button.trigger('click')
    await flushPromises()

    const icon = wrapper.findComponent({ name: 'Icon' })

    expect(icon.classes()).toContain('animate-spin')
    expect(icon?.vm?.name).toBe('i-lucide-loader-circle')

    resolve?.(null)
  })

  test.each([
    ['sync', () => {
      throw new Error('click error')
    }],
    ['async', () => Promise.reject(new Error('click error'))]
  ])('propagates %s click handler errors to onErrorCaptured', async (_, onClick) => {
    const onError = vi.fn(() => false)
    const wrapper = await mountSuspended({
      components: { Button },
      setup() {
        onErrorCaptured(onError)

        return { onClick }
      },
      template: `
        <Button loading-auto @click="onClick"> Click </Button>
      `
    })

    wrapper.find('button').trigger('click')
    await flushPromises()

    expect(onError).toHaveBeenCalledOnce()
    expect(wrapper.findComponent({ name: 'Icon' }).exists()).toBe(false)
  })

  test('with loading-auto works with forms', async () => {
    let resolve: any | null = null
    const wrapper = await mountSuspended({
      components: { Button, UForm },
      setup() {
        function onSubmit() {
          return new Promise(res => resolve = res)
        }

        const form = ref()
        return { form, onSubmit }
      },
      template: `
        <UForm :state="{}" ref="form" @submit="onSubmit">
          <Button type="submit" loading-auto> Click </Button>
        </UForm>
      `
    })

    const form = wrapper.setupState.form
    form.value.submit()
    await flushPromises()

    const icon = wrapper.findComponent({ name: 'Icon' })

    expect(icon.classes()).toContain('animate-spin')
    expect(icon?.vm?.name).toBe('i-lucide-loader-circle')

    resolve?.(null)
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(Button, {
      props: {
        label: 'Button',
        avatar: {
          src: 'https://github.com/benjamincanac.png',
          alt: 'Benjamin Canac'
        },
        trailingIcon: 'i-lucide-arrow-right'

      }
    })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  it.each(sizes as string[])('carries the shared geometry recipe at size %s', async (size) => {
    const wrapper = await mountSuspended(Button, { props: { label: 'Button', size: size as any, icon: 'i-lucide-rocket' } })

    const classes = wrapper.classes()
    expect(classes).toContain('py-(--py)')
    expect(classes).toContain('px-(--px)')
    expect(classes).toContain('rounded-[var(--ui-button-frame-radius,var(--ui-button-radius))]')
    expect(classes.some(name => name.startsWith('[--py:'))).toBe(true)
    expect(wrapper.get('[data-slot="leadingIcon"]').classes()).toContain('size-(--ui-control-icon-size)')
  })

  it('lets a consumer `rounded-*` class replace the derived radius', async () => {
    const wrapper = await mountSuspended(Button, { props: { label: 'Button', class: 'rounded-full' } })

    const classes = wrapper.classes()
    expect(classes).toContain('rounded-full')
    expect(classes.some(name => name.startsWith('rounded-['))).toBe(false)
  })

  it('lets a `ui.base` padding replace the derived padding', async () => {
    const wrapper = await mountSuspended(Button, { props: { label: 'Button', ui: { base: 'px-4' } } })

    const classes = wrapper.classes()
    expect(classes).toContain('px-4')
    expect(classes).not.toContain('px-(--px)')
  })

  it.each([['xs', 4], ['sm', 4], ['md', 5], ['lg', 5], ['xl', 6]])('keeps the upstream icon size as the fallback at size %s', async (size, spacing) => {
    const wrapper = await mountSuspended(Button, { props: { label: 'Button', size: size as any, icon: 'i-lucide-rocket' } })

    expect(wrapper.classes()).toContain(`[--ui-control-icon-size:--spacing(${spacing})]`)
    expect(wrapper.get('[data-slot="leadingIcon"]').classes()).toContain('supports-[height:1lh]:[--ui-control-icon-size:1lh]')
  })

  it('lets a `ui.leadingIcon` size replace the derived icon size', async () => {
    const wrapper = await mountSuspended(Button, { props: { label: 'Button', icon: 'i-lucide-rocket', ui: { leadingIcon: 'size-3' } } })

    const classes = wrapper.get('[data-slot="leadingIcon"]').classes()
    expect(classes).toContain('size-3')
    expect(classes).not.toContain('size-(--ui-control-icon-size)')
  })

  it.each([['ms-0'], ['ms-4']])('lets a `ui.leadingIcon` margin `%s` replace the icon pull-in', async (margin) => {
    const wrapper = await mountSuspended(Button, { props: { label: 'Button', icon: 'i-lucide-rocket', ui: { leadingIcon: margin } } })

    const classes = wrapper.get('[data-slot="leadingIcon"]').classes()
    expect(classes.filter(name => /(?:^|:)ms-/.test(name))).toEqual([margin])
  })

  it('lets a `ui.trailingIcon` margin replace the icon pull-in', async () => {
    const wrapper = await mountSuspended(Button, { props: { label: 'Button', trailingIcon: 'i-lucide-arrow-right', ui: { trailingIcon: 'me-0' } } })

    const classes = wrapper.get('[data-slot="trailingIcon"]').classes()
    expect(classes.filter(name => /(?:^|:)me-/.test(name))).toEqual(['me-0'])
  })

  it('replaces a slot class through a `:ui` function', async () => {
    const wrapper = await mountSuspended(Button, {
      props: {
        label: 'Button',
        ui: { label: () => 'text-3xl font-bold' }
      }
    })

    const label = wrapper.get('[data-slot="label"]')
    expect(label.classes()).toContain('text-3xl')
    // The default `truncate` class is dropped, not merged.
    expect(label.classes()).not.toContain('truncate')
  })
})

describe('Button press scale', () => {
  const pressScale = (classes: string[]) => classes.filter(name => /(?:^|:)scale-/.test(name))

  it.each(['solid', 'outline', 'soft', 'subtle', 'ghost'])('scales the %s variant while pressed', async (variant) => {
    const wrapper = await mountSuspended(Button, { props: { label: 'Button', variant: variant as any } })

    const classes = wrapper.classes()
    expect(pressScale(classes)).toEqual(['active:scale-(--ui-button-press-scale)'])
    expect(classes).toContain('[--ui-button-press-scale:0.96]')
    expect(classes).toContain('motion-reduce:[--ui-button-press-scale:1]')
    expect(classes).toContain('disabled:[--ui-button-press-scale:1]')
    expect(classes).toContain('aria-disabled:[--ui-button-press-scale:1]')
  })

  it('does not scale the link variant', async () => {
    const wrapper = await mountSuspended(Button, { props: { label: 'Button', variant: 'link' } })

    expect(pressScale(wrapper.classes())).toEqual([])
  })

  it('transitions scale with the colors, never `transition-all`', async () => {
    const wrapper = await mountSuspended(Button, { props: { label: 'Button' } })

    const transition = wrapper.classes().filter(name => name.startsWith('transition'))
    expect(transition).toHaveLength(1)
    expect(transition[0]).toMatch(/^transition-\[.*\bscale\b.*\]$/)
    expect(transition[0]).toContain('background-color')
    expect(wrapper.classes()).toContain('ease-out')
  })

  it('lets a consumer `active:scale-100` class remove the press scale', async () => {
    const wrapper = await mountSuspended(Button, { props: { label: 'Button', class: 'active:scale-100' } })

    expect(pressScale(wrapper.classes())).toEqual(['active:scale-100'])
  })

  it('lets a `ui.base` `active:scale-100` remove the press scale', async () => {
    const wrapper = await mountSuspended(Button, { props: { label: 'Button', ui: { base: 'active:scale-100' } } })

    expect(pressScale(wrapper.classes())).toEqual(['active:scale-100'])
  })
})
