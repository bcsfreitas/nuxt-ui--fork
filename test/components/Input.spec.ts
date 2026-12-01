import { describe, it, expect, test } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { renderEach } from '../component-render'
import { mount, flushPromises } from '@vue/test-utils'
import Input from '../../src/runtime/components/Input.vue'
import type { FormInputEvents } from '../../src/module'
import { renderForm } from '../utils/form'
import theme from '#build/ui/input'

describe('Input', () => {
  const sizes = Object.keys(theme.variants.size) as any
  const variants = Object.keys(theme.variants.variant) as any

  renderEach(Input, [
    // Props
    ['with id', { props: { id: 'id' } }],
    ['with name', { props: { name: 'name' } }],
    ['with type', { props: { type: 'password' } }],
    ['with placeholder', { props: { placeholder: 'Search...' } }],
    ['with disabled', { props: { disabled: true } }],
    ['with required', { props: { required: true } }],
    ['with file type', { props: { type: 'file' } }],
    ['with icon', { props: { icon: 'i-lucide-search' } }],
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
    ['with loading trailing and leadingIcon', { props: { loading: true, trailing: true, leadingIcon: 'i-lucide-arrow-left' } }],
    ['with loadingIcon', { props: { loading: true, loadingIcon: 'i-lucide-loader' } }],
    ...sizes.map((size: string) => [`with size ${size}`, { props: { size } }]),
    ...variants.map((variant: string) => [`with primary variant ${variant}`, { props: { variant } }]),
    ...variants.map((variant: string) => [`with primary variant ${variant} highlight`, { props: { variant, highlight: true } }]),
    ...variants.map((variant: string) => [`with neutral variant ${variant}`, { props: { variant, color: 'neutral' } }]),
    ...variants.map((variant: string) => [`with neutral variant ${variant} highlight`, { props: { variant, color: 'neutral', highlight: true } }]),
    ['with ariaLabel', { attrs: { 'aria-label': 'Aria label' } }],
    ['with as', { props: { as: 'section' } }],
    ['with class', { props: { class: 'absolute' } }],
    ['with ui', { props: { ui: { base: 'rounded-full' } } }],
    // Slots
    ['with default slot', { slots: { default: () => 'Default slot' } }],
    ['with leading slot', { slots: { leading: () => 'Leading slot' } }],
    ['with loading trailing and leading slot', { props: { loading: true, trailing: true }, slots: { leading: () => 'Leading slot' } }],
    ['with trailing slot', { slots: { trailing: () => 'Trailing slot' } }]
  ])

  renderEach(
    Input,
    [
      ['with .trim modifier', { props: { modelModifiers: { trim: true } } }, { input: 'input  ', expected: 'input' }],
      ['with .number modifier', { props: { modelModifiers: { number: true } } }, { input: '42', expected: 42 }],
      ['with .lazy modifier', { props: { modelModifiers: { lazy: true } } }, { input: 'input', expected: 'input' }],
      ['with .nullable modifier', { props: { modelModifiers: { nullable: true } } }, { input: '', expected: null }],
      ['with .optional modifier', { props: { modelModifiers: { optional: true } } }, { input: '', expected: undefined }],
      ['with .number and .nullable modifiers', { props: { modelModifiers: { number: true, nullable: true } } }, { input: '0', expected: 0 }],
      ['with .number and .optional modifiers', { props: { modelModifiers: { number: true, optional: true } } }, { input: '0', expected: 0 }],
      ['with .number and .nullable modifiers on an empty value', { props: { modelModifiers: { number: true, nullable: true } } }, { input: '', expected: null }],
      ['with .number and .optional modifiers on an empty value', { props: { modelModifiers: { number: true, optional: true } } }, { input: '', expected: undefined }],
      ['with number type and .nullable modifier', { props: { type: 'number', modelModifiers: { nullable: true } } }, { input: '0', expected: 0 }]
    ],
    '%s works',
    async (_nameOrHtml, options, spec) => {
      const wrapper = mount(Input, {
        ...options
      })

      const input = wrapper.find('input')
      await input.setValue(spec.input)

      expect(wrapper.emitted()).toMatchObject({ 'update:modelValue': [[spec.expected]] })
    }
  )

  it.each(sizes as string[])('carries the shared geometry recipe at size %s', async (size) => {
    const wrapper = await mountSuspended(Input, { props: { icon: 'i-lucide-search', size: size as any } })

    const frame = wrapper.classes()
    expect(frame.some(name => name.startsWith('[--py:'))).toBe(true)
    expect(frame).toContain('supports-[height:1lh]:[--ui-frame-radius:min(var(--ui-radius)_*_100,_var(--ui-radius)_+_(1lh_-_1rem)_/_4_+_var(--py))]')
    expect(wrapper.get('[data-slot="base"]').classes()).toEqual(expect.arrayContaining(['py-(--py)', 'px-(--px)', 'rounded-(--ui-frame-radius)', 'ps-(--ui-field-icon-padding)']))
    expect(wrapper.get('[data-slot="leading"]').classes()).toContain('ps-(--ui-field-inset)')
    expect(wrapper.get('[data-slot="leadingIcon"]').classes()).toContain('size-(--ui-control-icon-size)')
  })

  it('lets a consumer `rounded-*` / padding class replace the derived geometry', async () => {
    const wrapper = await mountSuspended(Input, { props: { ui: { base: 'rounded-full px-4' } } })

    const classes = wrapper.get('[data-slot="base"]').classes()
    expect(classes).toEqual(expect.arrayContaining(['rounded-full', 'px-4']))
    expect(classes).not.toContain('rounded-(--ui-frame-radius)')
    expect(classes).not.toContain('px-(--px)')
  })

  it.each([['xs', 3.5, 0.5], ['sm', 3.5, 0.5], ['md', 4, 1], ['lg', 4, 1], ['xl', 5, 1]])('keeps the trimmed icon size as the fallback at size %s', async (size, spacing, trim) => {
    const wrapper = await mountSuspended(Input, { props: { icon: 'i-lucide-search', size: size as any } })
    const classes = wrapper.classes()

    expect(classes).toContain(`[--ui-control-icon-size:--spacing(${spacing})]`)
    expect(classes).toContain(`[--ui-control-icon-trim:--spacing(${trim})]`)
    expect(wrapper.get('[data-slot="leadingIcon"]').classes()).toContain('supports-[height:1lh]:[--ui-control-icon-size:calc(1lh_-_var(--ui-control-icon-trim,0px))]')
  })

  it('lets a `ui.leadingIcon` size replace the derived icon size', async () => {
    const wrapper = await mountSuspended(Input, { props: { icon: 'i-lucide-search', ui: { leadingIcon: 'size-3' } } })

    const classes = wrapper.get('[data-slot="leadingIcon"]').classes()
    expect(classes).toContain('size-3')
    expect(classes).not.toContain('size-(--ui-control-icon-size)')
  })

  it('lets `ui.leadingIcon` / `ui.trailingIcon` margins stand alone', async () => {
    const wrapper = await mountSuspended(Input, { props: { icon: 'i-lucide-search', trailingIcon: 'i-lucide-x', ui: { leadingIcon: 'ms-4', trailingIcon: 'me-0' } } })

    expect(wrapper.get('[data-slot="leadingIcon"]').classes().filter(name => /(?:^|:)ms-/.test(name))).toEqual(['ms-4'])
    expect(wrapper.get('[data-slot="trailingIcon"]').classes().filter(name => /(?:^|:)me-/.test(name))).toEqual(['me-0'])
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(Input, {
      props: {
        placeholder: 'Enter text...'
      }
    })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  test('with .lazy modifier updates on change only', async () => {
    const wrapper = mount(Input, {
      props: {
        modelModifiers: { lazy: true }
      }
    })

    const input = wrapper.find('input')
    await input.trigger('update')
    expect(wrapper.emitted()).toMatchObject({ })

    await input.trigger('change')
    expect(wrapper.emitted()).toMatchObject({ 'update:modelValue': [['']] })
  })

  describe('emits', () => {
    test('update:modelValue event', async () => {
      const wrapper = mount(Input)
      const input = wrapper.find('input')
      await input.setValue('bob@dylan.com')
      expect(wrapper.emitted()).toMatchObject({ 'update:modelValue': [['bob@dylan.com']] })
    })

    test('change event', async () => {
      const wrapper = mount(Input)
      const input = wrapper.find('input')
      await input.setValue('bob@dylan.com')
      expect(wrapper.emitted()).toMatchObject({ change: [[{ type: 'change' }]] })
    })

    test('blur event', async () => {
      const wrapper = mount(Input)
      const input = wrapper.find('input')
      await input.trigger('blur')
      expect(wrapper.emitted()).toMatchObject({ blur: [[{ type: 'blur' }]] })
    })
  })

  describe('form integration', async () => {
    async function createForm(validateOn?: FormInputEvents[], eagerValidation?: boolean) {
      const wrapper = await renderForm({
        props: {
          validateOn,
          validateOnInputDelay: 0,
          async validate(state: any) {
            if (state.value !== 'valid')
              return [{ name: 'value', message: 'Error message' }]
            return []
          }
        },
        slotTemplate: `
        <UFormField name="value" :eager-validation="eagerValidation">
          <UInput id="input" v-model="state.value" />
        </UFormField>
        `,
        slotVars: {
          eagerValidation
        }
      })
      const input = wrapper.find('#input')
      return {
        wrapper,
        input
      }
    }

    test('validate on blur works', async () => {
      const { input, wrapper } = await createForm(['blur'])
      await input.trigger('blur')
      await flushPromises()
      expect(wrapper.text()).toContain('Error message')

      await input.setValue('valid')
      await input.trigger('blur')
      await flushPromises()
      expect(wrapper.text()).not.toContain('Error message')
    })

    test('validate on change works', async () => {
      const { input, wrapper } = await createForm(['change'])
      await input.trigger('change')
      await flushPromises()
      expect(wrapper.text()).toContain('Error message')

      input.setValue('valid')
      await input.trigger('change')
      await flushPromises()
      expect(wrapper.text()).not.toContain('Error message')
    })

    test('validate on input works', async () => {
      const { input, wrapper } = await createForm(['input'], true)
      await input.setValue('value')
      await flushPromises()
      expect(wrapper.text()).toContain('Error message')

      await input.setValue('valid')
      await flushPromises()
      expect(wrapper.text()).not.toContain('Error message')
    })

    test('validate on input without eager validation works', async () => {
      const { input, wrapper } = await createForm(['input'])

      await input.setValue('value')
      await flushPromises()
      expect(wrapper.text()).not.toContain('Error message')

      await input.trigger('blur')

      await input.setValue('value')
      await flushPromises()
      expect(wrapper.text()).toContain('Error message')

      await input.setValue('valid')
      await flushPromises()
      expect(wrapper.text()).not.toContain('Error message')
    })
  })
})
