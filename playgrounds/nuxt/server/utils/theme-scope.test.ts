import button from '../../../../src/theme/button'
import { describe, expect, it } from 'vitest'
import pill from './__fixtures__/theme-edit/pill'
import { classOverrides, findOverridingRules, scopeTarget } from './theme-scope'

const colors = ['primary', 'secondary', 'success', 'info', 'warning', 'error']

describe('classOverrides', () => {
  it('is true for the same property and modifiers only', () => {
    expect(classOverrides('rounded-full', 'rounded-md')).toBe(true)
    expect(classOverrides('bg-red-500', 'bg-primary/10')).toBe(true)
    expect(classOverrides('rounded-full', 'not-only:first:rounded-e-none')).toBe(false)
    expect(classOverrides('bg-red-500', 'hover:bg-primary')).toBe(false)
    expect(classOverrides('rounded-md', 'rounded-md')).toBe(false)
  })
})

describe('scopeTarget', () => {
  it('picks the slot, the variant value or the compound with exactly the scope\'s keys', () => {
    expect(scopeTarget(pill, {})).toBe('slot')
    expect(scopeTarget(pill, { size: 'sm' })).toBe('variant:size=sm')
    expect(scopeTarget(pill, { variant: 'solid', color: 'primary' })).toBe('compound:0')
    expect(scopeTarget(pill, { block: true, size: 'sm' })).toBe('compound:2')
    expect(scopeTarget(pill, { color: 'neutral', variant: 'solid' })).toBe('compound:new')
  })
})

describe('findOverridingRules', () => {
  it('lists the later rules of the scope that set the same property, and whether they stay inside it', () => {
    expect(findOverridingRules(pill, { part: 'base', to: 'rounded-full', scope: { variant: 'solid' } })).toEqual([
      { source: 'compound:0', part: 'base', class: 'rounded-lg', conditions: { color: 'primary', variant: 'solid' }, inside: true },
      { source: 'compound:2', part: 'base', class: 'rounded-none', conditions: { size: 'sm', block: true }, inside: false }
    ])
  })

  it('ignores rules outside the scope and rules merged before the target', () => {
    expect(findOverridingRules(pill, { part: 'base', to: 'rounded-full', scope: { color: 'neutral' } }).map(rule => rule.source)).toEqual(['compound:2'])
    expect(findOverridingRules(pill, { part: 'base', to: 'rounded-full', scope: { color: 'primary', variant: 'solid' } }).map(rule => rule.source)).toEqual(['compound:2'])
    expect(findOverridingRules(pill, { part: 'base', to: 'rounded-full', scope: { size: 'sm', block: true } })).toEqual([])
  })

  it('finds every Button rule with a plain fill when the fill changes for all buttons', () => {
    const theme = button({ theme: { colors, transitions: true } } as never)
    const sources = findOverridingRules(theme, { part: 'base', to: 'bg-red-500', scope: {} }).map(rule => rule.source)
    const solid = [0, 1, 2, 3, 4, 5]
    const soft = [12, 13, 14, 15, 16, 17]
    const subtle = [18, 19, 20, 21, 22, 23]
    const neutral = [36, 37, 38, 39]
    expect(sources).toEqual([...solid, ...soft, ...subtle, ...neutral].map(index => `compound:${index}`))
  })
})
