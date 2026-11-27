import { describe, expect, it } from 'vitest'
import button from '../../../../src/theme/button'
import { applyAttrsPatch, attrsPatch, pageCombo } from './matrix-sync'
import type { MatrixAttrs, MatrixEntry } from './matrix-sync'
import { previewCombo, themeVariantKeys } from './theme-inspect'

const theme = button({ theme: { colors: ['primary', 'secondary', 'success', 'info', 'warning', 'error'], transitions: true } } as any)
const keys = themeVariantKeys(theme)

function entry(attrs: MatrixAttrs): MatrixEntry {
  return { attrs, owned: Object.keys(attrs) }
}

describe('pageCombo', () => {
  it('reads the keys the page pins to one value', () => {
    expect(pageCombo(keys, { color: ['error'], variant: ['outline'], size: ['md', 'lg'] })).toEqual({ color: 'error', variant: 'outline' })
  })

  it('skips values the theme does not know and keys it does not have', () => {
    expect(pageCombo(keys, { color: ['nope'], orientation: ['vertical'] })).toEqual({})
  })

  it('reads booleans, also written as strings', () => {
    expect(pageCombo(keys, { block: [true], square: ['false'] })).toEqual({ block: true, square: false })
  })

  it('is empty without a page Matrix', () => {
    expect(pageCombo(keys, undefined)).toEqual({})
  })

  it('starts the Preview from the page values', () => {
    const combo = previewCombo(theme, pageCombo(keys, { color: ['error'], variant: ['solid', 'soft'], size: ['xl'] }))
    expect(combo).toMatchObject({ color: 'error', variant: 'solid', size: 'xl', block: false })
  })
})

describe('attrsPatch', () => {
  const prev = previewCombo(theme)

  it('narrows a page key to the Preview value', () => {
    const page = entry({ color: ['primary', 'success'], variant: ['solid'], size: ['md'] })
    expect(attrsPatch(keys, page, prev, { ...prev, color: 'error' })).toEqual({ set: { color: ['error'] }, remove: [] })
  })

  it('leaves string keys the page does not expose', () => {
    const page = entry({ size: ['md'] })
    expect(attrsPatch(keys, page, prev, { ...prev, color: 'error' })).toEqual({ set: {}, remove: [] })
  })

  it('touches only the keys that changed', () => {
    const page = entry({ color: ['primary', 'success'], size: ['md', 'lg'] })
    expect(attrsPatch(keys, page, prev, { ...prev, variant: 'soft' })).toEqual({ set: {}, remove: [] })
  })

  it('writes nothing when the page already shows the value', () => {
    const page = entry({ color: ['error'] })
    expect(attrsPatch(keys, page, prev, { ...prev, color: 'error' })).toEqual({ set: {}, remove: [] })
  })

  it('passes a boolean On to every instance and removes it on Off', () => {
    const page = entry({ color: ['primary'] })
    const on = attrsPatch(keys, page, prev, { ...prev, block: true })
    expect(on).toEqual({ set: { block: [true] }, remove: [] })
    applyAttrsPatch(page.attrs, on)
    expect(page.attrs).toEqual({ color: ['primary'], block: [true] })

    const off = attrsPatch(keys, page, { ...prev, block: true }, { ...prev, block: false })
    expect(off).toEqual({ set: {}, remove: ['block'] })
    applyAttrsPatch(page.attrs, off)
    expect(page.attrs).toEqual({ color: ['primary'] })
  })

  it('never passes false for a boolean the page does not own', () => {
    const page = entry({ color: ['primary'] })
    expect(attrsPatch(keys, page, { ...prev, loading: true }, { ...prev, loading: false })).toEqual({ set: {}, remove: [] })
  })

  it('keeps a boolean the page owns as a value', () => {
    const page = entry({ block: [true] })
    expect(attrsPatch(keys, page, { ...prev, block: true }, { ...prev, block: false })).toEqual({ set: { block: [false] }, remove: [] })
  })

  it('keeps keys that are not props on the panel', () => {
    const page = entry({ fieldGroup: ['horizontal'] })
    expect(attrsPatch(keys, page, prev, { ...prev, fieldGroup: 'vertical' })).toEqual({ set: {}, remove: [] })
  })

  it('leaves the page alone when a key goes back to unset', () => {
    const page = entry({ fieldGroup: ['horizontal'], color: ['error'] })
    expect(attrsPatch(keys, page, { ...prev, color: 'error' }, { ...prev, color: undefined })).toEqual({ set: {}, remove: [] })
  })
})
