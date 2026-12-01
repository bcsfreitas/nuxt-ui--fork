import { describe, it, expect } from 'vitest'
import { compile } from 'tailwindcss'
import { controlIconSize, controlLeadingIcon, controlPadding, controlPaddingSquare, controlPy, controlPyFromHeight, controlRadius, controlRadiusAt, controlTrailingIcon } from '../../src/theme/utils/control-geometry'

async function build(classes: string) {
  const compiler = await compile('@theme inline { --spacing: 0.25rem; --radius-md: calc(var(--ui-radius) * 1.5); }\n@tailwind utilities;')
  return compiler.build(classes.split(/\s+/).filter(Boolean))
}

/**
 * Collects the values of a custom property in the compiled CSS, split between the plain rules
 * and the rules inside `@supports` (which Tailwind emits after the plain ones).
 */
function declarations(css: string, property: string) {
  const [plainCss = '', ...enhancedCss] = css.split('@supports')
  const values = (text: string) => [...text.matchAll(new RegExp(String.raw`\s${property}:\s*([^;]+);`, 'g'))].map(match => match[1]!.trim())
  return { plain: values(plainCss), enhanced: values(enhancedCss.join('')) }
}

/**
 * Evaluates a CSS length expression in px by turning its math functions into JavaScript.
 */
function px(expression: string, values: Record<string, number>) {
  let js = expression.replace(/([\d.]+)rem/g, '($1 * 16)')
  for (const [name, value] of Object.entries(values)) {
    js = js.split(name).join(String(value))
  }
  js = js.replace(/\bmin\(/g, 'Math.min(').replace(/\bmax\(/g, 'Math.max(').replace(/\bcalc\(/g, '(')
  return Math.round(Number(new Function(`return ${js}`)()) * 100) / 100
}

const sizes = {
  xs: { py: 4, lh: 16, radius: 8, fallbackPx: 8 },
  sm: { py: 6, lh: 16, radius: 10, fallbackPx: 10 },
  md: { py: 6, lh: 20, radius: 11, fallbackPx: 10 },
  lg: { py: 8, lh: 20, radius: 13, fallbackPx: 12 },
  xl: { py: 8, lh: 24, radius: 14, fallbackPx: 12 }
} as const

describe('control geometry recipe', () => {
  it('sets the Button block padding per size', async () => {
    for (const [size, { py }] of Object.entries(sizes)) {
      const { plain } = declarations(await build(controlPy[size as keyof typeof sizes]), '--py')
      expect(px(plain[0]!, {})).toBe(py)
    }
  })

  it('derives the block padding from a fixed height', async () => {
    const { plain } = declarations(await build(controlPyFromHeight('--spacing(5)')), '--py')
    expect(px(plain[0]!, { '1lh': 16 })).toBe(2)
  })

  describe('radius', () => {
    it('grows with size at the default `--ui-radius`', async () => {
      const { enhanced } = declarations(await build(controlRadius('--ui-control-radius')), '--ui-control-radius')
      for (const { py, lh, radius } of Object.values(sizes)) {
        expect(px(enhanced[0]!, { 'var(--ui-radius)': 4, 'var(--py)': py, '1lh': lh })).toBe(radius)
      }
    })

    it('gives square corners when `--ui-radius` is 0', async () => {
      const { enhanced } = declarations(await build(controlRadius('--ui-control-radius')), '--ui-control-radius')
      for (const { py, lh } of Object.values(sizes)) {
        expect(px(enhanced[0]!, { 'var(--ui-radius)': 0, 'var(--py)': py, '1lh': lh })).toBe(0)
      }
    })

    it('gives the same corner as a fixed length per size, for an element without that size', async () => {
      for (const [size, { radius }] of Object.entries(sizes)) {
        const { plain, enhanced } = declarations(await build(controlRadiusAt('--ui-field-group-radius', size as keyof typeof sizes)), '--ui-field-group-radius')
        expect(plain).toEqual(['var(--radius-md)'])
        expect(px(enhanced[0]!, { 'var(--ui-radius)': 4 })).toBe(radius)
        expect(px(enhanced[0]!, { 'var(--ui-radius)': 0 })).toBe(0)
      }
    })

    it('falls back to `rounded-md` without `lh`', async () => {
      const css = await build(controlRadius('--ui-frame-radius'))
      expect(declarations(css, '--ui-frame-radius').plain).toEqual(['var(--radius-md)'])
      expect(css).toContain('@supports (height:1lh)')
    })
  })

  describe('padding', () => {
    it('reads the block and inline padding from `--py` and `--px`', async () => {
      const css = await build(controlPadding)
      expect(css).toContain('padding-block: var(--py)')
      expect(css).toContain('padding-inline: var(--px)')
    })

    it('gates the optical padding on both `cap` and `lh`', async () => {
      const css = await build(controlPadding)
      expect(css).toContain('@supports (height:1cap) and (height:1lh)')
      expect(css).not.toMatch(/@supports \(height:1cap\)\s*\{/)
    })

    it('falls back to the upstream inline padding without `cap`', async () => {
      const { plain, enhanced } = declarations(await build(controlPadding), '--px')
      for (const { py, fallbackPx } of Object.values(sizes)) {
        expect(px(plain[0]!, { 'var(--py)': py })).toBe(fallbackPx)
      }
      expect(enhanced[0]).toContain('1cap')
    })

    it('makes a square control as wide as tall, in both forms', async () => {
      const { plain, enhanced } = declarations(await build(controlPaddingSquare), '--px')
      expect(enhanced).toEqual(plain)
      for (const { py, lh } of Object.values(sizes)) {
        for (const trim of [0, 2, 4]) {
          const inline = px(plain[0]!, { 'var(--ui-control-icon-trim,0px)': trim, 'var(--py)': py })
          // The trimmed icon keeps the line box through its block margin, so the height stays `2 * py + 1lh`
          expect(2 * inline + (lh - trim)).toBe(2 * py + lh)
        }
      }
    })
  })

  it('sizes icons to the line height and pulls them into the padding', async () => {
    for (const [icon, margin] of [[controlLeadingIcon, 'margin-inline-start'], [controlTrailingIcon, 'margin-inline-end']] as const) {
      const css = await build(icon)
      const [plainCss = '', enhancedCss = ''] = css.split('@supports (height:1cap) and (height:1lh)')
      expect(plainCss).toContain('width: var(--ui-control-icon-size)')
      expect(plainCss).toContain('height: var(--ui-control-icon-size)')
      expect(plainCss).toContain(`${margin}: var(--ui-control-icon-inset)`)
      expect(enhancedCss).not.toContain(margin)
      expect(plainCss).toContain('margin-block: calc(var(--ui-control-icon-trim,0px) / 2)')
      expect(declarations(css, '--ui-control-icon-size').enhanced).toEqual(['calc(1lh - var(--ui-control-icon-trim,0px))'])
      expect(declarations(css, '--ui-control-icon-inset')).toEqual({ plain: ['0px'], enhanced: ['calc(var(--py) - var(--px) + var(--ui-control-icon-trim,0px) / 2)'] })
    }
  })

  it('keeps the trimmed icon size per size without `lh`', async () => {
    const icons = { xs: 14, sm: 14, md: 16, lg: 16, xl: 20 }
    for (const [size, iconPx] of Object.entries(icons)) {
      const css = await build(controlIconSize[size as keyof typeof icons])
      const { plain } = declarations(css, '--ui-control-icon-size')
      const { plain: trim } = declarations(css, '--ui-control-icon-trim')
      expect(px(plain[0]!, {})).toBe(iconPx)
      // The fallback matches the enhanced `1lh - trim`, so browsers without `lh` draw the same icon
      expect(sizes[size as keyof typeof sizes].lh - px(trim[0]!, {})).toBe(iconPx)
    }
  })
})
