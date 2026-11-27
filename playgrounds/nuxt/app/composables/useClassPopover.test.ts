// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, shallowRef } from 'vue'
import button from '../../../../src/theme/button'
import { getDefaultConfig } from '../../../../src/utils/defaults'
import { createMerge } from '../utils/theme-inspect'
import { createClassPreview } from './useClassPopover'

const theme = button({ theme: { colors: ['primary', 'secondary', 'success', 'info', 'warning', 'error'], transitions: true } } as any)
const merge = createMerge(getDefaultConfig().tv.twMergeConfig)

// A Button instance as Vue leaves it on its root element
function mountButton(area: Element, props: Record<string, unknown>) {
  const element = document.createElement('button')
  element.setAttribute('data-slot', 'base')
  element.setAttribute('class', 'inline-flex rounded-md px-2.5')
  const instance = { type: { __name: 'Button', __file: '/src/runtime/components/Button.vue' }, props, parent: null, subTree: { el: element } }
  Object.assign(element, { __vueParentComponent: instance })
  area.append(element)
  return element
}

const scopes: Array<ReturnType<typeof effectScope>> = []

function setup() {
  document.body.innerHTML = '<div data-copy-element-area></div>'
  const area = document.querySelector('[data-copy-element-area]')!
  const solid = mountButton(area, { variant: 'solid', color: 'primary' })
  const outline = mountButton(area, { variant: 'outline', color: 'primary' })
  const scope = effectScope()
  scopes.push(scope)
  const preview = scope.run(() => createClassPreview({ theme, name: 'Button', merge: () => merge }))!
  return { area, solid, outline, scope, preview }
}

const flush = () => new Promise(resolve => setTimeout(resolve, 0))

describe('createClassPreview', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ css: '' }))))
  })
  afterEach(() => {
    scopes.splice(0).forEach(scope => scope.stop())
    vi.unstubAllGlobals()
  })

  it('keeps every pinned edit on the page, in order, over the scope they apply to', async () => {
    const { solid, outline, preview } = setup()

    await preview.pin([
      { part: 'base', from: 'rounded-md', to: 'rounded-full', scope: {} },
      { part: 'base', from: 'rounded-full', to: 'rounded-sm', scope: { variant: 'solid', color: 'primary' } }
    ])

    expect(solid.getAttribute('class')).toBe('inline-flex px-2.5 rounded-sm')
    expect(outline.getAttribute('class')).toBe('inline-flex px-2.5 rounded-full')
  })

  it('shows the highlighted option over the pinned edits, and clear keeps the pinned ones', async () => {
    const { solid, outline, preview } = setup()
    await preview.pin([{ part: 'base', from: 'rounded-md', to: 'rounded-full', scope: {} }])

    await preview.show({ part: 'base', from: 'rounded-full', to: 'rounded-none', scope: { variant: 'outline' } })
    expect(outline.getAttribute('class')).toBe('inline-flex px-2.5 rounded-none')
    expect(solid.getAttribute('class')).toBe('inline-flex px-2.5 rounded-full')

    preview.clear()
    expect(outline.getAttribute('class')).toBe('inline-flex px-2.5 rounded-full')
  })

  it('puts the page back when the pinned list empties (Save, Revert, route change)', async () => {
    const { solid, preview } = setup()
    await preview.pin([{ part: 'base', from: 'rounded-md', to: 'rounded-full', scope: {} }])

    await preview.pin([])

    expect(solid.getAttribute('class')).toBe('inline-flex rounded-md px-2.5')
  })

  it('puts the pinned edits back after Vue re-renders an element or mounts an instance', async () => {
    const { area, solid, preview } = setup()
    await preview.pin([{ part: 'base', from: 'rounded-md', to: 'rounded-full', scope: {} }])

    solid.setAttribute('class', 'inline-flex rounded-md px-3')
    const added = mountButton(area, { variant: 'soft', color: 'primary' })
    await flush()

    expect(solid.getAttribute('class')).toBe('inline-flex px-3 rounded-full')
    expect(added.getAttribute('class')).toBe('inline-flex px-2.5 rounded-full')
  })

  it('shows edits pinned before the theme loaded once it loads (Design → Code → Design)', async () => {
    document.body.innerHTML = '<div data-copy-element-area></div>'
    const solid = mountButton(document.querySelector('[data-copy-element-area]')!, { variant: 'solid', color: 'primary' })
    const loaded = shallowRef<typeof theme>()
    const scope = effectScope()
    scopes.push(scope)
    const preview = scope.run(() => createClassPreview({ theme: loaded, name: 'Button', merge: () => merge }))!

    await preview.pin([{ part: 'base', from: 'rounded-md', to: 'rounded-full', scope: {} }])
    expect(solid.getAttribute('class')).toBe('inline-flex rounded-md px-2.5')

    loaded.value = theme
    await nextTick()
    expect(solid.getAttribute('class')).toBe('inline-flex px-2.5 rounded-full')
  })

  it('restores the page when the scope is disposed', async () => {
    const { solid, scope, preview } = setup()
    await preview.pin([{ part: 'base', from: 'rounded-md', to: 'rounded-full', scope: {} }])

    scope.stop()
    solid.setAttribute('class', 'inline-flex rounded-md px-3')
    await flush()

    expect(solid.getAttribute('class')).toBe('inline-flex rounded-md px-3')
  })

  it('drops a pinned list that a newer one replaced while its CSS compiled', async () => {
    const { solid, preview } = setup()

    const first = preview.pin([{ part: 'base', from: 'rounded-md', to: 'rounded-full', scope: {} }])
    await preview.pin([])
    await first

    expect(solid.getAttribute('class')).toBe('inline-flex rounded-md px-2.5')
  })
})
