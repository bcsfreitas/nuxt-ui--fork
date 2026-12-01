import { describe, it, expect, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { createSSRApp, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { renderEach } from '../component-render'
import Kbd from '../../src/runtime/components/Kbd.vue'
import theme from '#build/ui/kbd'

describe('Kbd', () => {
  const sizes = Object.keys(theme.variants.size) as any
  const variants = Object.keys(theme.variants.variant) as any

  renderEach(Kbd, [
    // Props
    ['with value', { props: { value: 'K' } }],
    ['with platform-specific value', { props: { value: 'meta' } }],
    ...sizes.map((size: string) => [`with size ${size}`, { props: { value: 'K', size } }]),
    ...variants.map((variant: string) => [`with primary variant ${variant}`, { props: { value: 'K', variant } }]),
    ...variants.map((variant: string) => [`with neutral variant ${variant}`, { props: { value: 'K', variant, color: 'neutral' } }]),
    ['with as', { props: { value: 'K', as: 'span' } }],
    ['with class', { props: { value: 'K', class: 'font-bold' } }],
    // Slots
    ['with default slot', { slots: { default: () => 'Default slot' } }]
  ])

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(Kbd, {
      props: {
        value: 'K'
      }
    })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  it.each(sizes as string[])('derives its block padding and radius from the fixed height at size %s', async (size) => {
    const wrapper = await mountSuspended(Kbd, { props: { value: 'K', size: size as any } })

    const classes = wrapper.classes()
    expect(classes).toContain('rounded-(--ui-kbd-radius)')
    expect(classes.some(name => name.startsWith('[--py:calc((--spacing('))).toBe(true)
    expect(classes.some(name => name.startsWith('supports-[height:1lh]:[--ui-kbd-radius:'))).toBe(true)
    expect(classes).toContain('px-1')
  })

  it('keeps today\'s `rounded-sm` corner without `lh`', async () => {
    const wrapper = await mountSuspended(Kbd, { props: { value: 'K' } })

    const classes = wrapper.classes()
    expect(classes).toContain('[--ui-kbd-radius:var(--radius-sm)]')
    expect(classes).not.toContain('[--ui-kbd-radius:var(--radius-md)]')
  })

  it('lets a consumer `rounded-*` class replace the derived radius', async () => {
    const wrapper = await mountSuspended(Kbd, { props: { value: 'K', class: 'rounded-full' } })

    const classes = wrapper.classes()
    expect(classes).toContain('rounded-full')
    expect(classes).not.toContain('rounded-(--ui-kbd-radius)')
  })

  it('lets a `ui.base` radius replace the derived radius', async () => {
    const wrapper = await mountSuspended(Kbd, { props: { value: 'K', ui: { base: 'rounded-none' } } })

    const classes = wrapper.classes()
    expect(classes).toContain('rounded-none')
    expect(classes).not.toContain('rounded-(--ui-kbd-radius)')
  })

  it('hydrates platform-specific keys without mismatch after another Kbd has mounted', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const mounted = await mountSuspended(Kbd, { props: { value: 'meta' } })

    const html = await renderToString(createSSRApp(() => h(Kbd, { value: 'meta' })))
    const container = document.createElement('div')
    container.innerHTML = html
    expect(Array.from(container.querySelectorAll('kbd > span'), span => span.textContent)).toEqual(['⌘', 'Ctrl'])

    const app = createSSRApp(() => h(Kbd, { value: 'meta' }))
    app.mount(container)
    await nextTick()

    expect(warn.mock.calls.flat().join('\n')).not.toMatch(/Hydration/)
    expect(container.innerHTML).toBe(html)

    app.unmount()
    mounted.unmount()
    warn.mockRestore()
  })
})

describe('Kbd control shadow', () => {
  it.each(['outline', 'subtle'])('draws the neutral %s edge with the control shadow, without a hover state', async (variant) => {
    const wrapper = await mountSuspended(Kbd, { props: { value: 'K', color: 'neutral', variant: variant as any } })

    const classes = wrapper.classes()
    expect(classes).toEqual(expect.arrayContaining(['ring', 'ring-inset', 'ring-transparent', 'shadow-(--ui-shadow-control)']))
    expect(classes).not.toContain('ring-accented')
    expect(classes.some(name => name.includes('shadow-(--ui-shadow-control-hover)'))).toBe(false)
  })

  it.each([
    ['class', { class: 'ring-error shadow-none' }],
    ['ui.base', { ui: { base: 'ring-error shadow-none' } }]
  ])('lets a consumer `ring-*` / `shadow-none` through `%s` replace the control edge', async (_, override) => {
    const wrapper = await mountSuspended(Kbd, { props: { value: 'K', color: 'neutral', variant: 'outline', ...override } as any })

    const classes = wrapper.classes()
    expect(classes).toContain('ring-error')
    expect(classes).toContain('shadow-none')
    expect(classes).not.toContain('ring-transparent')
    expect(classes).not.toContain('shadow-(--ui-shadow-control)')
  })
})

describe('Kbd colored control edge', () => {
  it.each([
    ['primary', 'outline', '50'],
    ['error', 'outline', '50'],
    ['primary', 'subtle', '25'],
    ['error', 'subtle', '25']
  ])('draws the %s %s edge as the control shadow in its color, without a hover state', async (color, variant, strength) => {
    const wrapper = await mountSuspended(Kbd, { props: { value: 'K', color: color as any, variant: variant as any } })

    const classes = wrapper.classes()
    expect(classes).toEqual(expect.arrayContaining(['ring', 'ring-inset', 'ring-transparent', `control-edge-${color}/${strength}`, 'shadow-(--ui-control-edge-shadow)', `text-${color}`]))
    expect(classes).not.toContain(`ring-${color}/${strength}`)
    expect(classes.some(name => name.includes('shadow-(--ui-control-edge-shadow-hover)'))).toBe(false)
  })

  it.each([
    ['outline', []],
    ['subtle', ['bg-primary/10']]
  ])('keeps the colored %s fill', async (variant, fill) => {
    const wrapper = await mountSuspended(Kbd, { props: { value: 'K', color: 'primary', variant: variant as any } })

    const classes = wrapper.classes()
    expect(classes.filter(name => name.startsWith('bg-'))).toEqual(fill)
  })

  it.each([
    ['class', { class: 'ring-info shadow-none' }],
    ['ui.base', { ui: { base: 'ring-info shadow-none' } }]
  ])('lets a consumer `ring-*` / `shadow-none` through `%s` replace the colored edge', async (_, override) => {
    const wrapper = await mountSuspended(Kbd, { props: { value: 'K', color: 'primary', variant: 'outline', ...override } as any })

    const classes = wrapper.classes()
    expect(classes).toEqual(expect.arrayContaining(['ring-info', 'shadow-none']))
    expect(classes).not.toContain('ring-transparent')
    expect(classes).not.toContain('shadow-(--ui-control-edge-shadow)')
  })
})
