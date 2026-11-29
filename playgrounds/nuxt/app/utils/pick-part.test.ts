import { describe, expect, it } from 'vitest'
import button from '../../../../src/theme/button'
import { findPick, instanceRoot, pickPreview } from './pick-part'
import type { PickElement, PickInstance } from './pick-part'

const theme = button({ theme: { colors: ['primary', 'secondary', 'success', 'info', 'warning', 'error'], transitions: true } } as any)
const parts = Object.keys(theme.slots)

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

// The page area > Matrix > UButton (> ULink > ULinkBase rendering `<button data-slot="base">`) with a leading icon and a label
function page({ navbar = false, props = { color: 'primary', variant: 'solid', size: 'md', icon: 'i-lucide-rocket', label: 'Icon', leading: false, trailing: false } }: { navbar?: boolean, props?: Record<string, unknown> } = {}) {
  const pageInstance = instance('button', undefined, {}, false)
  const wrapper = navbar ? instance('Navbar', pageInstance, {}, false) : instance('Matrix', pageInstance, {}, false)
  const owner = instance('Button', wrapper, props)
  const linkBase = instance('LinkBase', instance('Link', owner))
  const icon = new FakeElement(instance('Icon', owner), 'leadingIcon')
  const label = new FakeElement(owner, 'label')
  const text = new FakeElement(owner)
  label.append(text)
  const root = new FakeElement(linkBase, 'base').append(icon, label)
  const area = new FakeElement(undefined).append(new FakeElement(wrapper).append(root))
  return { area, root, icon, label, text, owner }
}

describe('findPick', () => {
  it('picks the leading icon part of the hovered button', () => {
    const { area, icon, owner } = page()

    expect(findPick(icon, { name: 'Button', parts, area })).toEqual({ element: icon, part: 'leadingIcon', owner })
  })

  it('climbs from an element without a slot to the part that holds it', () => {
    const { area, label, text } = page()

    expect(findPick(text, { name: 'Button', parts, area })?.part).toBe('label')
    expect(findPick(text, { name: 'Button', parts, area })?.element).toBe(label)
  })

  it('picks the base on the root rendered by an inner component', () => {
    const { area, root, owner } = page()

    expect(findPick(root, { name: 'Button', parts, area })).toEqual({ element: root, part: 'base', owner })
  })

  it('ignores other components', () => {
    const { area, icon } = page()

    expect(findPick(icon, { name: 'Badge', parts, area })).toBeUndefined()
  })

  it('ignores buttons of the playground navbar', () => {
    const { area, icon } = page({ navbar: true })

    expect(findPick(icon, { name: 'Button', parts, area })).toBeUndefined()
  })

  it('ignores elements outside the page area', () => {
    const { icon } = page()

    expect(findPick(icon, { name: 'Button', parts, area: new FakeElement(undefined) })).toBeUndefined()
  })
})

describe('pickPreview', () => {
  it('previews a solid primary md button with a leading icon as leading', () => {
    const { root, owner } = page()

    expect(pickPreview(theme, owner, root)).toEqual({
      color: 'primary',
      variant: 'solid',
      size: 'md',
      block: false,
      square: false,
      leading: true,
      trailing: false,
      loading: false,
      active: false
    })
  })

  it('uses the defaults for props the instance leaves unset', () => {
    const { root, owner } = page({ props: { color: undefined, variant: 'outline', size: undefined, label: 'Button' } })

    expect(pickPreview(theme, owner, root)).toMatchObject({ color: 'primary', variant: 'outline', size: 'md', leading: true })
  })
})

describe('instanceRoot', () => {
  it('returns the element of the subtree', () => {
    const root = new FakeElement(undefined, 'base')

    expect(instanceRoot({ subTree: { el: root } })).toBe(root)
  })

  it('returns the first element of a fragment, past its text anchor', () => {
    const root = new FakeElement(undefined, 'base')

    expect(instanceRoot({ subTree: { el: { nodeType: 3 }, children: [{ el: { nodeType: 8 } }, null, { el: root }] } })).toBe(root)
  })

  it('returns nothing for an instance that renders no element', () => {
    expect(instanceRoot({})).toBeUndefined()
    expect(instanceRoot({ subTree: { el: { nodeType: 8 }, children: 'text' } })).toBeUndefined()
  })
})
