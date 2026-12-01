import { controlRadiusAt } from './utils/control-geometry'

// A colored edge (`control-edge-*`) sets `--ui-control-lift`, so that item rises above its neighbours and shows its edge on every side; focus rises above it
export const fieldGroupVariant = {
  fieldGroup: {
    horizontal: 'not-only:first:rounded-e-none not-only:last:rounded-s-none not-last:not-first:rounded-none z-(--ui-control-lift) focus-visible:z-[2]',
    vertical: 'not-only:first:rounded-b-none not-only:last:rounded-t-none not-last:not-first:rounded-none z-(--ui-control-lift) focus-visible:z-[2]'
  }
}

// Reka UI renders a hidden native `<select>` or `<input>` right after the trigger of `Select` and `SelectMenu` when they have a `name`,
// so the trigger is never the `:last-child` of the group, ignore these hidden elements to find the last item instead
export const fieldGroupVariantWithHiddenInput = {
  fieldGroup: {
    horizontal: 'first:not-nth-last-[1_of_:not(input[aria-hidden],select[aria-hidden])]:rounded-e-none not-first:nth-last-[1_of_:not(input[aria-hidden],select[aria-hidden])]:rounded-s-none not-first:not-nth-last-[1_of_:not(input[aria-hidden],select[aria-hidden])]:rounded-none focus-visible:z-[2]',
    vertical: 'first:not-nth-last-[1_of_:not(input[aria-hidden],select[aria-hidden])]:rounded-b-none not-first:nth-last-[1_of_:not(input[aria-hidden],select[aria-hidden])]:rounded-t-none not-first:not-nth-last-[1_of_:not(input[aria-hidden],select[aria-hidden])]:rounded-none focus-visible:z-[2]'
  }
}

export const fieldGroupVariantWithRoot = {
  fieldGroup: {
    horizontal: {
      root: 'group has-focus-visible:z-[2]',
      base: 'group-not-only:group-first:rounded-e-none group-not-only:group-last:rounded-s-none group-not-last:group-not-first:rounded-none'
    },
    vertical: {
      root: 'group has-focus-visible:z-[2]',
      base: 'group-not-only:group-first:rounded-b-none group-not-only:group-last:rounded-t-none group-not-last:group-not-first:rounded-none'
    }
  }
}

export default {
  // Colored controls paint their fill over the page background, so a neighbour's edge doesn't show through it
  base: 'relative [--ui-control-fill-base:var(--ui-bg)]',
  variants: {
    // The controls' outer corner at the group size, read by children that keep their own size (a Badge prefix)
    size: {
      xs: controlRadiusAt('--ui-field-group-radius', 'xs'),
      sm: controlRadiusAt('--ui-field-group-radius', 'sm'),
      md: controlRadiusAt('--ui-field-group-radius', 'md'),
      lg: controlRadiusAt('--ui-field-group-radius', 'lg'),
      xl: controlRadiusAt('--ui-field-group-radius', 'xl')
    },
    orientation: {
      horizontal: 'inline-flex -space-x-px',
      vertical: 'flex flex-col -space-y-px'
    }
  },
  defaultVariants: {
    size: 'lg'
  }
}
