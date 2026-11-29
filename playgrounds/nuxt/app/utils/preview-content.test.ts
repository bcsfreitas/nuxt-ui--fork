import { describe, expect, it } from 'vitest'
import button from '../../../../src/theme/button'
import { contentCombo, contentToggles, findInstances, instancePropNames, replacedVariants, themePropsKey } from './preview-content'
import type { WalkInstance, WalkVNode } from './preview-content'
import { themeVariantKeys } from './theme-inspect'

const theme = button({ theme: { colors: ['primary', 'secondary', 'success', 'info', 'warning', 'error'], transitions: true } } as any)
const keys = themeVariantKeys(theme)
const buttonProps = ['label', 'icon', 'leading', 'leadingIcon', 'trailing', 'trailingIcon', 'loading', 'avatar', 'disabled', 'color', 'size']

describe('contentToggles', () => {
  it('offers the content a component has props for', () => {
    expect(contentToggles(buttonProps, keys).map(toggle => toggle.key)).toEqual(['leadingIcon', 'trailingIcon', 'avatar', 'disabled'])
  })

  it('leaves props the theme has as a variant to their variant switch', () => {
    expect(contentToggles(buttonProps, keys).some(toggle => toggle.key === 'loading')).toBe(false)
  })

  it('offers Icon only without a leading icon prop', () => {
    expect(contentToggles(['icon', 'title', 'description'], []).map(toggle => toggle.key)).toEqual(['icon', 'description'])
  })

  it('drops the variant a theme does not have', () => {
    expect(contentToggles(['leadingIcon'], [])[0]?.variant).toBeUndefined()
    expect(contentToggles(['leadingIcon'], keys)[0]?.variant).toBe('leading')
  })
})

describe('replacedVariants', () => {
  it('lists the variant switches the content replaces', () => {
    expect(replacedVariants(contentToggles(buttonProps, keys))).toEqual(['leading', 'trailing'])
  })
})

describe('contentCombo', () => {
  const toggles = contentToggles(buttonProps, keys)

  it('turns a variant on while one of its contents is on', () => {
    expect(contentCombo(toggles, { avatar: {} }, { size: 'md' })).toEqual({ size: 'md', leading: true, trailing: false })
  })

  it('turns it off when none is', () => {
    expect(contentCombo(toggles, {}, { leading: true, trailing: true })).toEqual({ leading: false, trailing: false })
  })
})

describe('themePropsKey', () => {
  it('lowercases the first letter', () => {
    expect(themePropsKey('InputMenu')).toBe('inputMenu')
    expect(themePropsKey('Button')).toBe('button')
  })
})

describe('findInstances', () => {
  const instance = (name: string, props: Record<string, unknown>, subTree?: WalkVNode): WalkInstance => ({ type: { __name: name }, props, subTree })

  it('walks components, Suspense branches and children, not into a found instance', () => {
    const inner = instance('Button', { label: undefined })
    const first = instance('Button', { leadingIcon: undefined }, { children: [{ component: inner }] })
    const second = instance('Button', { avatar: undefined })
    const page = instance('ButtonPage', {}, { children: [{ component: first }, 'text', { children: [{ component: second }] }] })
    const root: WalkVNode = { children: [{ suspense: { activeBranch: { component: page } } }] }

    const found = findInstances(root, 'Button')
    expect(found).toEqual([first, second])
    expect(instancePropNames(found)).toEqual(['leadingIcon', 'avatar'])
  })

  it('finds nothing without a root', () => {
    expect(findInstances(undefined, 'Button')).toEqual([])
  })
})
