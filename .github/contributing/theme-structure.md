# Theme Structure

Theme files define component styling using Tailwind Variants.

## File Location

Themes live in `src/theme/` with kebab-case naming (e.g., `button.ts`, `input-menu.ts`).

## Static Theme (Simple Components)

For components without dynamic colors:

```ts
export default {
  slots: {
    root: 'w-full',
    item: 'border-b border-default last:border-b-0',
    trigger: 'flex items-center gap-1.5 font-medium text-sm py-3.5',
    content: 'overflow-hidden',
    body: 'text-sm pb-3.5'
  },
  variants: {
    disabled: {
      true: {
        trigger: 'cursor-not-allowed opacity-75'
      }
    }
  }
}
```

## Dynamic Theme (With Module Options)

For components using theme colors:

```ts
import type { ModuleOptions } from '../module'

export default (options: Required<ModuleOptions>) => ({
  slots: {
    base: ['font-medium inline-flex items-center', options.theme.transitions && 'transition-colors'],
    label: 'truncate',
    leadingIcon: 'shrink-0',
    trailingIcon: 'shrink-0'
  },
  variants: {
    color: {
      // Dynamic colors from module options
      ...Object.fromEntries((options.theme.colors || []).map((color: string) => [color, ''])),
      neutral: ''
    },
    variant: {
      solid: '',
      outline: '',
      soft: '',
      subtle: ''
    },
    size: {
      xs: { base: 'text-xs px-2 py-1', leadingIcon: 'size-3' },
      sm: { base: 'text-xs px-2.5 py-1.5', leadingIcon: 'size-4' },
      md: { base: 'text-sm px-2.5 py-1.5', leadingIcon: 'size-5' },
      lg: { base: 'text-sm px-3 py-2', leadingIcon: 'size-5' },
      xl: { base: 'text-base px-3 py-2', leadingIcon: 'size-6' }
    }
  },
  compoundVariants: [
    // Color + variant combinations
    ...(options.theme.colors || []).map((color: string) => ({
      color,
      variant: 'solid',
      class: `bg-${color} text-inverted`
    })),
    ...(options.theme.colors || []).map((color: string) => ({
      color,
      variant: 'outline',
      class: `text-${color} ring ring-inset ring-${color}/50`
    })),
    // Neutral variants
    {
      color: 'neutral',
      variant: 'solid',
      class: 'text-inverted bg-inverted'
    },
    {
      color: 'neutral',
      variant: 'outline',
      class: 'ring ring-inset ring-accented text-default bg-default'
    }
  ],
  defaultVariants: {
    color: 'primary',
    variant: 'solid',
    size: 'md'
  }
})
```

## Reusing Variants

Import shared variants from other themes:

```ts
import type { ModuleOptions } from '../module'
import { fieldGroupVariant } from './field-group'

export default (options: Required<ModuleOptions>) => ({
  slots: { ... },
  variants: {
    ...fieldGroupVariant,
    // Additional variants
  }
})
```

## Control Geometry

Controls on the Button size scale share one geometry recipe, `src/theme/utils/control-geometry.ts`. Each size sets only the block padding `--py`; the optical inline padding, the line-height icons and the growing radius derive from it, and browsers without `lh`/`cap` keep the upstream padding and `rounded-md`.

```ts
import { controlIconSize, controlLeadingIcon, controlPadding, controlPaddingSquare, controlPy, controlRadius } from './utils/control-geometry'

export default {
  slots: {
    base: ['rounded-(--ui-badge-radius)', controlRadius('--ui-badge-radius'), controlPadding],
    leadingIcon: controlLeadingIcon
  },
  variants: {
    size: {
      md: { base: `${controlPy.md} ${controlIconSize.md} text-sm` }
    }
  },
  compoundVariants: [{ square: true, class: controlPaddingSquare }]
}
```

- Read the radius with a plain `rounded-(--var)`, never a `supports-[...]:rounded-*`: tailwind-merge only drops conflicts with the same variant, so a consumer `rounded-full` would lose. The icon pull-in works the same way: `controlLeadingIcon` / `controlTrailingIcon` read `--ui-control-icon-inset` with a plain `ms-(--var)` / `me-(--var)`, so a consumer `ms-0` wins.
- A compound variant that overrides an enhanced variable repeats its `supports-[...]:` form (`controlPaddingSquare` does).
- Values that read both `cap` and `lh` are gated on both (`controlEnhanced`): Firefox 97–119 has `cap` without `lh`.
- Icons read `--ui-control-icon-size`: each size declares the upstream box on the padded element (`controlIconSize.md`, or a literal `[--ui-control-icon-size:--spacing(4)]` off the Button scale), so browsers without `lh` keep it.
- A size whose old padding isn't `py + --spacing(1)` adds a plain `[--px:...]`: it replaces the fallback, the enhanced `--px` stays.
- `controlRadius('--ui-frame-radius')` publishes the corner to nested frame shapes; declare it on the element that sets `--py`.
- Fixed-height controls without padding derive `--py` with `controlPyFromHeight('--spacing(5)')`.

## Semantic Colors

Always use semantic colors, never Tailwind palette colors:

### Text Colors
- `text-default` - Primary text
- `text-muted` - Secondary text
- `text-dimmed` - Tertiary/placeholder text
- `text-highlighted` - Emphasized text
- `text-inverted` - Text on dark backgrounds

### Background Colors
- `bg-default` - Primary background
- `bg-elevated` - Elevated surface (cards, dropdowns)
- `bg-accented` - Subtle accent background
- `bg-inverted` - Inverted (dark) background

### Border Colors
- `border-default` - Standard borders
- `ring-default` - Standard rings used as borders (`ring ring-inset ring-default`)
- `ring-accented` - Accented rings
- `divide-default` - Dividers

### Surface Shadows
Surfaces and controls draw their edge with a shadow token instead of a `ring-default` border. Each token has a light, a dark and a `prefers-contrast: more` value in `src/runtime/index.css`, so the theme file only reads it:
- `shadow-(--ui-shadow-control)` / `shadow-(--ui-shadow-control-hover)` - Edge of a control (Button outline, Input, Checkbox…)
- `--ui-shadow-raised` - Raised surface (Card `shaded` reads it through `--ui-card-shadow`)
- `shadow-(--ui-shadow-overlay)` - Floating surface (Popover, Tooltip, menus, Select content, NavigationMenu viewport, Modal, Slideover, Drawer, Toast, floating Sidebar): a hairline plus `shadow-lg` depth in light, a white 8% ring plus depth in dark, a solid `--ui-border-control` line in high contrast
- `--ui-overlay-edge` - The color of that hairline in each mode; arrows read it (`stroke-(--ui-overlay-edge)`, `border-(--ui-overlay-edge)`) so they join the surface's edge

A consumer `shadow-none` replaces the token; a consumer `ring ring-<color>` draws on top of it. The edge line lives inside the shadow, so replacing the shadow (`shadow-none`, `shadow-xl`) also removes the edge: to keep one, add a `ring` (`shadow-xl ring ring-(--ui-overlay-edge)`).

### Theme Colors
Primary colors used with variants:
- `primary`, `secondary`, `success`, `info`, `warning`, `error`, `neutral`

Usage in compoundVariants:
```ts
`bg-${color}` // background
`text-${color}` // text color
`ring-${color}` // ring/border
`ring-${color}/50` // with opacity
```

### Focus
Draw focus with the focus utilities from `src/runtime/index.css`, never a raw `/25` color: they keep the plain look by default and strengthen under `prefers-contrast: more`.
- Outline form, for the `focus-visible` outline of every interactive element: `outline-focus-${color}` (or `outline-focus-inverted` for `neutral`) plus `focus-visible:outline-3`. It is the color at 25% opacity, and becomes opaque and pulled toward the main text in high contrast (at least 3:1 against `bg-default` and `bg-elevated`).
- Ring form, for the focus and `highlight` ring of input-like fields: `focus-visible:ring-2 focus-visible:ring-focus-${color}` (or `ring-focus-inverted`). It is the plain color, pulled toward the main text in high contrast so it beats the control edge.

```ts
`outline-focus-${color} focus-visible:outline-3` // focus outline
`focus-visible:ring-2 focus-visible:ring-focus-${color}` // focus ring of input-like fields
```

## Logical Properties (RTL)

Components must work in RTL by default. Reka's `dir` is already wired through `UApp`, so the theme only needs to stay direction-agnostic: always use CSS **logical** properties, never physical ones.

| Physical (avoid) | Logical (use) |
|---|---|
| `ml-*` / `mr-*` | `ms-*` / `me-*` |
| `pl-*` / `pr-*` | `ps-*` / `pe-*` |
| `left-*` / `right-*` | `start-*` / `end-*` |
| `text-left` / `text-right` | `text-start` / `text-end` |
| `border-l` / `border-r` | `border-s` / `border-e` |
| `rounded-l/r-*` | `rounded-s/e-*` |
| `rounded-tl/tr/bl/br-*` | `rounded-ss/se/es/ee-*` |

These render identically in LTR, so prefer them even when a component has no RTL case yet.

Some things logical properties don't cover, handle them explicitly:
- **`transform`** (`translate-x-*`, `-scale-x-*`) does not flip. Add an `rtl:` counterpart when it is direction-dependent (e.g. `translate-x-1/2 rtl:-translate-x-1/2`). Centering (`*-1/2` with a translate) is symmetric and needs nothing.
- **`cursor-w/e-resize`** and **gradients** (`bg-gradient-to-l/r`) are physical with no logical form, add `rtl:` counterparts.
- **Transitions** must name the logical property they animate (`transition-[inset-inline-start,inset-inline-end,width]`, not `transition-[left,right,width]`).
- An **`absolute`** element needs an explicit `start-*`/`end-*` anchor, don't rely on its static position (unreliable in RTL).

Keep physical only when the class is tied to a physical prop **value** (`side`, `direction`, `position` = `left`/`right`), or when positioning is driven by a Reka `offsetLeft`-based CSS variable (which already tracks correctly in RTL).

## Conditional Transitions

Add transitions based on module options:

```ts
slots: {
  base: [
    'rounded-md font-medium',
    options.theme.transitions && 'transition-colors'
  ]
}
```

## Animations

Common animation classes:
```ts
// Accordion expand/collapse
content: 'data-[state=open]:animate-[accordion-down_200ms_var(--ease-out)] data-[state=closed]:animate-[accordion-up_200ms_var(--ease-out)]'

// Modal fade/scale
overlay: 'data-[state=open]:animate-[fade-in_200ms_var(--ease-out)] data-[state=closed]:animate-[fade-out_200ms_var(--ease-out)]'
content: 'data-[state=open]:animate-[scale-in_200ms_var(--ease-out)] data-[state=closed]:animate-[scale-out_200ms_var(--ease-out)]'

// Loading spinner
leadingIcon: 'animate-spin'
```

## Compound Variants

Apply styles when multiple conditions match:

```ts
compoundVariants: [
  // Color + variant
  {
    color: 'primary',
    variant: 'solid',
    class: 'bg-primary text-inverted'
  },
  
  // Size + boolean
  {
    size: 'sm',
    square: true,
    class: 'p-1'
  },
  
  // Multiple slots
  {
    loading: true,
    leading: true,
    class: {
      leadingIcon: 'animate-spin'
    }
  },
  
  // Array of variants
  {
    color: 'neutral',
    variant: ['outline', 'subtle'],
    class: 'focus-visible:ring-2 focus-visible:ring-inverted'
  }
]
```

## Slot Naming Conventions

| Slot | Usage |
|------|-------|
| `root` | Outermost wrapper |
| `base` | Main interactive element |
| `leading` / `trailing` | Icon/content containers |
| `leadingIcon` / `trailingIcon` | Icon elements |
| `label` | Text label |
| `content` | Main content area |
| `overlay` | Background overlay |
| `header` / `body` / `footer` | Structural sections |
