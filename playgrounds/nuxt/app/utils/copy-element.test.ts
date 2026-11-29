import { describe, expect, it } from 'vitest'
import button from '../../../../src/theme/button'
import { copyTarget, pageInstances } from './copy-element'
import type { PickElement, PickInstance } from './pick-part'
import { previewCombo } from './theme-inspect'

const theme = button({ theme: { colors: ['primary', 'secondary', 'success', 'info', 'warning', 'error'], transitions: true } } as any)

function instance(name: string, parent?: PickInstance, props: Record<string, unknown> = {}, library = true): PickInstance {
  return { type: { __name: name, __file: library ? `/src/runtime/components/${name}.vue` : `/playgrounds/nuxt/app/components/${name}.vue` }, parent, props }
}

class FakeElement implements PickElement {
  parentElement: FakeElement | null = null
  children: FakeElement[] = []

  constructor(public __vueParentComponent: PickInstance | undefined, private slot?: string) {}

  append(...children: FakeElement[]) {
    for (const child of children) {
      child.parentElement = this
      this.children.push(child)
    }
    return this
  }

  getAttribute(name: string) {
    return name === 'data-slot' ? this.slot ?? null : null
  }

  querySelectorAll(): FakeElement[] {
    return this.children.flatMap(child => [...(child.getAttribute('data-slot') ? [child] : []), ...child.querySelectorAll()])
  }
}

// A UButton (> ULink > ULinkBase) rendering `<button data-slot="base">` with a label
function buttonElement(wrapper: PickInstance, props: Record<string, unknown>) {
  const owner = instance('Button', wrapper, props)
  const link = instance('Link', owner)
  const linkBase = instance('LinkBase', link)
  const root = new FakeElement(linkBase, 'base').append(new FakeElement(owner, 'label'))
  for (const component of [owner, link, linkBase]) {
    component.subTree = { el: root }
  }
  return root
}

function page(buttons: Record<string, unknown>[], { navbar }: { navbar?: Record<string, unknown> } = {}) {
  const pageInstance = instance('button', undefined, {}, false)
  const matrix = instance('Matrix', pageInstance, {}, false)
  const area = new FakeElement(undefined)
  if (navbar) {
    const bar = instance('Navbar', pageInstance, {}, false)
    area.append(new FakeElement(bar).append(buttonElement(bar, navbar)))
  }
  const elements = buttons.map(props => buttonElement(matrix, props))
  area.append(new FakeElement(matrix).append(...elements))
  return { area, elements }
}

const solidPrimary = { color: 'primary', variant: 'solid', size: 'md' }
const solidError = { color: 'error', variant: 'solid', size: 'md' }

describe('pageInstances', () => {
  it('lists each instance once, in document order, without the navbar', () => {
    const { area, elements } = page([solidPrimary, solidError], { navbar: solidPrimary })

    expect(pageInstances([area], { name: 'Button', theme }).map(instance => instance.root)).toEqual(elements)
  })
})

describe('copyTarget', () => {
  it('copies the first instance that matches the preview, named after the component', () => {
    const { area, elements } = page([solidError, solidPrimary, solidPrimary])

    expect(copyTarget([area], { name: 'Button', theme, preview: previewCombo(theme, solidPrimary) })).toEqual({ element: elements[1], name: 'Button' })
    expect(copyTarget([area], { name: 'Button', theme, preview: previewCombo(theme, solidError) })).toEqual({ element: elements[0], name: 'Button' })
  })

  it('falls back to the first instance when none matches', () => {
    const { area, elements } = page([solidPrimary, solidError])

    expect(copyTarget([area], { name: 'Button', theme, preview: previewCombo(theme, { ...solidPrimary, size: 'xl' }) })?.element).toBe(elements[0])
  })

  it('copies nothing when the page renders no instance', () => {
    const { area } = page([], { navbar: solidPrimary })

    expect(copyTarget([area], { name: 'Button', theme, preview: previewCombo(theme) })).toBeUndefined()
  })

  it('takes the outermost library instance whose root holds the instance', () => {
    const pageInstance = instance('tooltip', undefined, {}, false)
    const tooltip = instance('Tooltip', pageInstance)
    const area = new FakeElement(undefined)
    const root = buttonElement(tooltip, solidPrimary)
    const wrapper = new FakeElement(tooltip).append(root)
    tooltip.subTree = { el: wrapper }
    area.append(wrapper)

    expect(copyTarget([area], { name: 'Button', theme, preview: previewCombo(theme, solidPrimary) })).toEqual({ element: wrapper, name: 'Tooltip' })
  })
})
