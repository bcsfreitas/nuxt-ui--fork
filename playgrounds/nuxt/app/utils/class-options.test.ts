import { describe, expect, it } from 'vitest'
import { classOptions, filterClassOptions } from './class-options'

const colors = ['primary', 'secondary', 'success', 'info', 'warning', 'error', 'neutral']

describe('classOptions', () => {
  it('lists the radius scale with values, the current class first and checked', () => {
    const options = classOptions('Radius', 'rounded-md', { colors })

    expect(options[0]).toEqual({ class: 'rounded-md', value: '6px', current: true })
    expect(options.map(option => option.class)).toEqual(['rounded-md', 'rounded-none', 'rounded-xs', 'rounded-sm', 'rounded-lg', 'rounded-xl', 'rounded-2xl', 'rounded-3xl', 'rounded-full'])
    expect(options.find(option => option.class === 'rounded-none')).toEqual({ class: 'rounded-none', value: '0px' })
    expect(options.find(option => option.class === 'rounded-full')?.value).toBe('pill')
    expect(options.filter(option => option.current)).toHaveLength(1)
  })

  it('keeps a current class that is not in the scale at the top', () => {
    const options = classOptions('Radius', 'rounded-[var(--ui-button-radius)]', { colors })

    expect(options[0]).toEqual({ class: 'rounded-[var(--ui-button-radius)]', current: true })
    expect(options).toHaveLength(10)
  })

  it('keeps the side of a radius and the axis of a padding', () => {
    expect(classOptions('Radius', 'rounded-s-lg', { colors }).map(option => option.class)).toContain('rounded-s-full')
    const padding = classOptions('Padding', 'px-2.5', { colors })
    expect(padding[0]).toEqual({ class: 'px-2.5', value: '10px', current: true })
    expect(padding.map(option => option.class)).toContain('px-4')
    expect(padding.every(option => option.class.startsWith('px-'))).toBe(true)
  })

  it('lists semantic and theme colors for Fill and Text', () => {
    const fill = classOptions('Fill', 'bg-primary', { colors }).map(option => option.class)
    expect(fill.slice(0, 1)).toEqual(['bg-primary'])
    expect(fill).toEqual(expect.arrayContaining(['bg-default', 'bg-muted', 'bg-elevated', 'bg-accented', 'bg-inverted', 'bg-error', 'bg-neutral', 'bg-transparent']))

    const text = classOptions('Text', 'text-inverted', { colors: ['primary', 'neutral'] }).map(option => option.class)
    expect(text).toEqual(expect.arrayContaining(['text-dimmed', 'text-muted', 'text-toned', 'text-default', 'text-highlighted', 'text-primary', 'text-neutral']))
    expect(text).not.toContain('text-error')
  })

  it('lists sizes with pixel values for Text size, Gap and Weight', () => {
    expect(classOptions('Text size', 'text-sm', { colors }).slice(0, 3)).toEqual([
      { class: 'text-sm', value: '14px', current: true },
      { class: 'text-xs', value: '12px' },
      { class: 'text-base', value: '16px' }
    ])
    expect(classOptions('Gap', 'gap-1.5', { colors })[0]).toEqual({ class: 'gap-1.5', value: '6px', current: true })
    expect(classOptions('Weight', 'font-medium', { colors })[0]).toEqual({ class: 'font-medium', value: '500', current: true })
  })

  it('offers only the current class for labels without a list', () => {
    expect(classOptions('Other', 'inline-flex', { colors })).toEqual([{ class: 'inline-flex', current: true }])
    expect(classOptions('Hover', 'hover:bg-primary/75', { colors })).toEqual([{ class: 'hover:bg-primary/75', current: true }])
  })
})

describe('filterClassOptions', () => {
  const options = classOptions('Radius', 'rounded-md', { colors })

  it('returns every option for an empty query', () => {
    expect(filterClassOptions(options, '  ')).toBe(options)
  })

  it('keeps the options whose class contains the query, then offers the typed text', () => {
    expect(filterClassOptions(options, '2xl').map(option => option.class)).toEqual(['rounded-2xl', '2xl'])
    expect(filterClassOptions(options, ' rounded ').at(-1)).toEqual({ class: 'rounded', typed: true })
  })

  it('offers a typed class that matches nothing as the only choice', () => {
    expect(filterClassOptions(options, 'rounded-[3px]')).toEqual([{ class: 'rounded-[3px]', typed: true }])
  })

  it('does not offer a typed value that is not one safe class', () => {
    expect(filterClassOptions(options, 'rounded-lg px-2')).toEqual([])
    expect(filterClassOptions(options, 'bg-[url("x")]')).toEqual([])
    expect(filterClassOptions(options, 'rounded-full').map(option => option.class)).toEqual(['rounded-full'])
  })
})
