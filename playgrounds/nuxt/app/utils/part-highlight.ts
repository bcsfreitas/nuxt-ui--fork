import { scopeCovers } from './class-preview'
import type { EditScope } from './class-preview'
import { PANEL_ONLY } from './matrix-sync'
import { findPick, instanceRoot, pickPreview } from './pick-part'
import type { PickElement, PickInstance } from './pick-part'
import { themeParts } from './theme-inspect'
import type { InspectableTheme, PreviewCombo } from './theme-inspect'

export interface HighlightOptions {
  /** Component name of the Design target, e.g. `Button` */
  name: string
  /** The part (theme slot) to highlight */
  part: string
  theme: InspectableTheme
  /** The Design tab Preview */
  preview: PreviewCombo
  /** The root element an instance renders, for `pickPreview`; defaults to `instanceRoot` */
  rootOf?: (owner: PickInstance) => PickElement | undefined
}

export interface HighlightRect {
  top: number
  left: number
  right: number
}

/** Whether an instance with this combination renders the Preview; keys the panel alone sets (`fieldGroup`) are left out */
export function matchesPreview(preview: PreviewCombo, combo: PreviewCombo): boolean {
  const scope = Object.fromEntries(Object.entries(preview).filter(([key]) => !PANEL_ONLY.includes(key)))
  return scopeCovers(scope as EditScope, combo)
}

/**
 * The elements of `part` the page's target instances render (`[data-slot=<part>]` inside each area, owned by an
 * instance named `name`): those of the instances that match the Preview, else those of every instance.
 */
export function highlightElements<Element extends PickElement>(areas: Iterable<Element>, { name, part, theme, preview, rootOf = instanceRoot }: HighlightOptions): Element[] {
  const parts = themeParts(theme)
  if (!parts.includes(part)) {
    return []
  }

  const all: Element[] = []
  const matching: Element[] = []
  for (const area of areas) {
    for (const element of Array.from(area.querySelectorAll(`[data-slot="${part}"]`)) as Element[]) {
      if (element.getAttribute('data-slot') !== part) {
        continue
      }
      const pick = findPick(element, { name, parts, area })
      if (pick?.element !== element) {
        continue
      }
      all.push(element)
      if (matchesPreview(preview, pickPreview(theme, pick.owner, rootOf(pick.owner)))) {
        matching.push(element)
      }
    }
  }
  return matching.length ? matching : all
}

/** Index of the top-most rect, the start-most among those on the same row (within 1px); -1 when there is none */
export function firstRectIndex(rects: HighlightRect[], rtl = false): number {
  let index = -1
  rects.forEach((rect, i) => {
    const best = rects[index]
    const sameRow = best && Math.abs(rect.top - best.top) < 1
    if (!best || (sameRow ? (rtl ? rect.right > best.right : rect.left < best.left) : rect.top < best.top)) {
      index = i
    }
  })
  return index
}
