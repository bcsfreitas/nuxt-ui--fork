import { readFileSync } from 'node:fs'
import { join } from 'pathe'
import { h } from 'vue'
import { describe, it, expect } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { renderEach } from '../component-render'
import FieldGroup from '../../src/runtime/components/FieldGroup.vue'
import buttonTheme from '#build/ui/button'
import { UBadge, UInput, UButton, USelect, USelectMenu } from '#components'

describe('FieldGroup', () => {
  const sizes = Object.keys(buttonTheme.variants.size) as any

  renderEach(FieldGroup, [
    // Props
    ['with as', { props: { as: 'section' } }],
    ['with class', { props: { class: 'absolute' } }],
    // Slots
    ['with default slot', {
      slots: {
        default: {
          components: { UInput, UButton },
          template: `<UInput /> <UButton> Click me! </UButton>`
        }
      }
    }],
    ['orientation vertical with default slot', {
      props: { orientation: 'vertical' },
      slots: {
        default: {
          components: { UInput, UButton },
          template: `<UInput /> <UButton> Click me! </UButton>`
        }
      }
    }],
    ['with select and select menu in default slot', {
      slots: {
        default: {
          components: { UButton, USelect, USelectMenu },
          template: `<UButton> Click me! </UButton> <USelect name="select" /> <USelectMenu name="select-menu" />`
        }
      }
    }],
    ['orientation vertical with select and select menu in default slot', {
      props: { orientation: 'vertical' },
      slots: {
        default: {
          components: { UButton, USelect, USelectMenu },
          template: `<UButton> Click me! </UButton> <USelect name="select" /> <USelectMenu name="select-menu" />`
        }
      }
    }],
    ...sizes.map((size: string) =>
      [`with size ${size}`, {
        props: { size },
        slots: {
          default: {
            components: { UInput, UButton },
            template: `<UInput /> <UButton> Click me! </UButton>`
          }
        }
      }]
    )
  ])

  it.each(sizes as string[])('publishes the corner of its size at size %s', async (size) => {
    const wrapper = await mountSuspended(FieldGroup, { props: { size: size as any } })

    const declarations = wrapper.classes().filter(name => name.includes('[--ui-field-group-radius:'))
    expect(declarations).toHaveLength(2)
    expect(declarations).toContain('[--ui-field-group-radius:var(--radius-md)]')
  })

  it.each(['horizontal', 'vertical'])('gives a Badge prefix the group corner in %s orientation', async (orientation) => {
    const wrapper = await mountSuspended(FieldGroup, {
      props: { orientation: orientation as any, size: 'xl' },
      slots: {
        default: {
          components: { UBadge, UInput },
          template: `<UBadge size="lg" label="https://" /> <UInput />`
        } as any
      }
    })

    const classes = wrapper.get('[data-slot="base"]').classes()
    expect(classes).toContain('rounded-(--ui-badge-radius)')
    expect(classes.filter(name => name.includes('[--ui-badge-radius:'))).toEqual([
      '[--ui-badge-radius:var(--ui-field-group-radius,var(--radius-md))]',
      'supports-[height:1lh]:[--ui-badge-radius:var(--ui-field-group-radius,var(--radius-md))]'
    ])
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(FieldGroup, {
      slots: {
        default: {
          template: `<UInput /> <UButton> Click me! </UButton>`
        }
      }
    })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })
})

describe('FieldGroup colored control fill', () => {
  it('gives its controls the page background under their colored fill', async () => {
    const wrapper = await mountSuspended(FieldGroup)

    expect(wrapper.classes()).toContain('[--ui-control-fill-base:var(--ui-bg)]')
  })
})

describe('FieldGroup colored item lift', () => {
  const css = readFileSync(join(process.cwd(), 'src/runtime/index.css'), 'utf-8')

  function mountGroup(orientation: 'horizontal' | 'vertical', button: Record<string, any> = {}) {
    return mountSuspended(FieldGroup, {
      props: { orientation },
      slots: {
        default: () => [
          h(UButton, { label: 'Neutral', color: 'neutral', variant: 'outline' }),
          h(UButton, { label: 'Primary', color: 'primary', variant: 'outline', ...button }),
          h(UInput)
        ]
      }
    })
  }

  it.each(['horizontal', 'vertical'] as const)('lifts %s items by the control lift and puts focus above it', async (orientation) => {
    const wrapper = await mountGroup(orientation)
    const [neutral, primary] = wrapper.findAll('button')

    for (const button of [neutral!, primary!]) {
      expect(button.classes()).toEqual(expect.arrayContaining(['z-(--ui-control-lift)', 'focus-visible:z-[2]']))
      expect(button.classes()).not.toContain('focus-visible:z-[1]')
    }
    expect(wrapper.find('input').element.parentElement!.className).toContain('has-focus-visible:z-[2]')
  })

  it('raises only colored edges, without inheritance', () => {
    const start = css.indexOf('@utility control-edge-*')
    const utility = css.slice(start, css.indexOf('}', start))

    expect(utility).toContain('--ui-control-lift: 1;')
    expect(css).toMatch(/@property --ui-control-lift \{\s*syntax: "\*";\s*inherits: false;\s*\}/)
  })

  it('lets a consumer `z-*` replace the lift', async () => {
    const wrapper = await mountGroup('horizontal', { class: 'z-10' })
    const primary = wrapper.findAll('button')[1]!

    expect(primary.classes()).toContain('z-10')
    expect(primary.classes()).not.toContain('z-(--ui-control-lift)')
  })
})
