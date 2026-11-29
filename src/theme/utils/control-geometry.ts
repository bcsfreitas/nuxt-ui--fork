/**
 * Shared geometry for the controls on the Button size scale (Button, the Input family, Badge, Kbd, Tabs).
 *
 * Each size sets one value, the block padding `--py`; the inline padding, the icon box and the corner
 * derive from it and from the line height. Enhancements live in custom properties read by plain
 * utilities (`py-(--py)`, `rounded-(--var)`), so a consumer `rounded-*` / `px-*` class still wins
 * through tailwind-merge. Browsers without `cap` / `lh` keep the upstream padding and `rounded-md`.
 */

type CustomProperty = `--${string}`

type ControlSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

// Block padding and text line height per size on the Button scale (heights 24/28/32/36/40)
const controlScale = {
  xs: { py: '--spacing(1)', lineHeight: '1rem' },
  sm: { py: '--spacing(1.5)', lineHeight: '1rem' },
  md: { py: '--spacing(1.5)', lineHeight: '1.25rem' },
  lg: { py: '--spacing(2)', lineHeight: '1.25rem' },
  xl: { py: '--spacing(2)', lineHeight: '1.5rem' }
} as const satisfies Record<ControlSize, { py: string, lineHeight: string }>

export const controlPy = {
  xs: `[--py:${controlScale.xs.py}]`,
  sm: `[--py:${controlScale.sm.py}]`,
  md: `[--py:${controlScale.md.py}]`,
  lg: `[--py:${controlScale.lg.py}]`,
  xl: `[--py:${controlScale.xl.py}]`
} as const

/**
 * Block padding for a control with a fixed height and no padding of its own (Kbd): the line box
 * sits centred, so `--py = (height - 1lh) / 2`. `height` is a CSS length in Tailwind arbitrary
 * syntax, e.g. `--spacing(5)`.
 */
export function controlPyFromHeight(height: string) {
  return `[--py:calc((${height}_-_1lh)_/_2)]`
}

/**
 * Variant gating every value that reads both `cap` and `lh` (the optical padding and what depends on it).
 * Firefox 97–119 has `cap` but not `lh`: gated on `cap` alone, the value would be invalid there and drop to 0.
 */
export const controlEnhanced = 'supports-[(height:1cap)_and_(height:1lh)]'

// Optical inline padding `--py + (1lh - 1cap) / 2` centres the cap height; without `cap` / `lh`, `--py + --spacing(1)` is the upstream padding
export const controlPadding = `py-(--py) px-(--px) [--px:calc(var(--py)_+_--spacing(1))] ${controlEnhanced}:[--px:calc(var(--py)_+_(1lh_-_1cap)_/_2)]`

// Square / icon-only control. Repeats the enhanced form: a compound variant is emitted after the base's enhanced `--px` and must override it too.
// Adds half the icon trim on each side so a trimmed icon keeps the control square
export const controlPaddingSquare = `[--px:calc(var(--py)_+_var(--ui-control-icon-trim,0px)_/_2)] ${controlEnhanced}:[--px:calc(var(--py)_+_var(--ui-control-icon-trim,0px)_/_2)]`

// Icon per size on the Button scale, below the line height (14/14/16/16/20 px): the trim off `1lh`, and the same size as a plain
// value for browsers without `lh`. Declare it on the padded element
export const controlIconSize = {
  xs: '[--ui-control-icon-size:--spacing(3.5)] [--ui-control-icon-trim:--spacing(0.5)]',
  sm: '[--ui-control-icon-size:--spacing(3.5)] [--ui-control-icon-trim:--spacing(0.5)]',
  md: '[--ui-control-icon-size:--spacing(4)] [--ui-control-icon-trim:--spacing(1)]',
  lg: '[--ui-control-icon-size:--spacing(4)] [--ui-control-icon-trim:--spacing(1)]',
  xl: '[--ui-control-icon-size:--spacing(5)] [--ui-control-icon-trim:--spacing(1)]'
} as const

// Icon at the line height minus `--ui-control-icon-trim` (0 unless a control sets it), read through `--ui-control-icon-size` so a consumer
// `size-*` still wins and old browsers keep the size's fallback. Half the trim goes back as block margin, so the line box and the control height don't change
export const controlIcon = 'shrink-0 size-(--ui-control-icon-size) my-[calc(var(--ui-control-icon-trim,0px)_/_2)] supports-[height:1lh]:[--ui-control-icon-size:calc(1lh_-_var(--ui-control-icon-trim,0px))]'

// Pull-in toward the edge so the icon sits as far from the side as from the top, 0 without `cap` / `lh`. Read by a plain margin utility so a consumer `ms-*` / `me-*` still wins
const controlIconInset = `[--ui-control-icon-inset:0px] ${controlEnhanced}:[--ui-control-icon-inset:calc(var(--py)_-_var(--px)_+_var(--ui-control-icon-trim,0px)_/_2)]`

export const controlLeadingIcon = `${controlIcon} ms-(--ui-control-icon-inset) ${controlIconInset}`

export const controlTrailingIcon = `${controlIcon} me-(--ui-control-icon-inset) ${controlIconInset}`

/**
 * Declares the corner in `variable`: `--ui-radius + (1lh - 1rem) / 4 + --py`, concentric with a
 * line-height icon sitting `--py` from the edge (xs 8, sm 10, md 11, lg 13, xl 14 px at the default
 * `--ui-radius`), 0 when `--ui-radius` is 0, `--radius-md` without `lh`. The element still reads it
 * with a plain `rounded-(<variable>)` utility. Pass `--ui-frame-radius` to publish it to nested frame
 * shapes (`frame-shape-*`), and declare it on the element that sets `--py`.
 */
export function controlRadius(variable: CustomProperty) {
  return `[${variable}:var(--radius-md)] supports-[height:1lh]:[${variable}:min(var(--ui-radius)_*_100,_var(--ui-radius)_+_(1lh_-_1rem)_/_4_+_var(--py))]`
}

/**
 * Declares the corner of a Button-scale `size` in `variable`, written with that size's padding and
 * line height as fixed lengths instead of `--py` / `1lh`. For an element that doesn't carry the
 * size itself (a FieldGroup publishing its controls' corner to a Badge prefix).
 */
export function controlRadiusAt(variable: CustomProperty, size: ControlSize) {
  const { py, lineHeight } = controlScale[size]
  return `[${variable}:var(--radius-md)] supports-[height:1lh]:[${variable}:min(var(--ui-radius)_*_100,_var(--ui-radius)_+_(${lineHeight}_-_1rem)_/_4_+_${py})]`
}
