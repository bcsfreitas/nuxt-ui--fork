import { describe, expect, it } from 'vitest'
import button from '../../../../src/theme/button'
import { firstRectIndex, highlightElements, matchesPreview } from './part-highlight'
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

const roots = new Map<PickInstance, FakeElement>()
const rootOf = (owner: PickInstance) => roots.get(owner)

// A UButton rendering `<button data-slot="base">` with a leading icon (when `icon`) and a label
function buttonElement(wrapper: PickInstance, props: Record<string, unknown>) {
  const owner = instance('Button', wrapper, props)
  const children = [new FakeElement(owner, 'label')]
  if (props.icon) {
    children.unshift(new FakeElement(instance('Icon', owner), 'leadingIcon'))
  }
  const root = new FakeElement(instance('LinkBase', instance('Link', owner)), 'base').append(...children)
  roots.set(owner, root)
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

const leadingIcon = (element: FakeElement) => element.children.find(child => child.getAttribute('data-slot') === 'leadingIcon')

describe('matchesPreview', () => {
  it('compares every key of the preview', () => {
    const combo = previewCombo(theme, { color: 'error', variant: 'solid' })

    expect(matchesPreview(previewCombo(theme, { color: 'error', variant: 'solid' }), combo)).toBe(true)
    expect(matchesPreview(previewCombo(theme, { color: 'primary', variant: 'solid' }), combo)).toBe(false)
    expect(matchesPreview(previewCombo(theme, { color: 'error', variant: 'solid', loading: true }), combo)).toBe(false)
  })

  it('leaves out keys only the panel sets', () => {
    const combo = previewCombo(theme, {})

    expect(matchesPreview({ ...combo, fieldGroup: 'horizontal' }, combo)).toBe(true)
  })
})

describe('highlightElements', () => {
  it('returns the part of the instances that match the preview', () => {
    const { area, elements } = page([
      { color: 'primary', icon: 'i-lucide-rocket' },
      { color: 'error', icon: 'i-lucide-rocket' },
      { color: 'error', icon: 'i-lucide-rocket' }
    ])
    const preview = previewCombo(theme, { color: 'error', leading: true })

    expect(highlightElements([area], { name: 'Button', part: 'leadingIcon', theme, preview, rootOf })).toEqual([leadingIcon(elements[1]!), leadingIcon(elements[2]!)])
  })

  it('falls back to every instance when none matches', () => {
    const { area, elements } = page([{ color: 'primary' }, { color: 'secondary' }])
    const preview = previewCombo(theme, { color: 'error' })

    expect(highlightElements([area], { name: 'Button', part: 'base', theme, preview, rootOf })).toEqual(elements)
  })

  it('returns nothing for a part no instance renders', () => {
    const { area } = page([{ color: 'primary' }])

    expect(highlightElements([area], { name: 'Button', part: 'leadingAvatar', theme, preview: previewCombo(theme), rootOf })).toEqual([])
    expect(highlightElements([area], { name: 'Button', part: 'unknown', theme, preview: previewCombo(theme), rootOf })).toEqual([])
  })

  it('skips the playground navbar and other components', () => {
    const { area, elements } = page([{ color: 'primary' }], { navbar: { color: 'primary' } })

    expect(highlightElements([area], { name: 'Button', part: 'base', theme, preview: previewCombo(theme), rootOf })).toEqual(elements)
    expect(highlightElements([area], { name: 'Badge', part: 'base', theme, preview: previewCombo(theme), rootOf })).toEqual([])
  })
})

describe('firstRectIndex', () => {
  it('picks the top-most rect, then the start-most on that row', () => {
    const rects = [{ top: 40, left: 0, right: 10 }, { top: 10.4, left: 50, right: 60 }, { top: 10, left: 20, right: 30 }]

    expect(firstRectIndex(rects)).toBe(2)
    expect(firstRectIndex(rects, true)).toBe(1)
    expect(firstRectIndex([])).toBe(-1)
  })
})
