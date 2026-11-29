import { matchesPreview } from './part-highlight'
import { findPick, instanceName, instanceRoot, isLibraryComponent, pickPreview } from './pick-part'
import type { PickElement, PickInstance } from './pick-part'
import { themeParts } from './theme-inspect'
import type { InspectableTheme, PreviewCombo } from './theme-inspect'

export interface PageInstance<Element extends PickElement = PickElement> {
  owner: PickInstance
  root: Element
  area: Element
}

export interface CopyTarget<Element extends PickElement = PickElement> {
  /** The element to copy: the root of the outermost library instance around the picked one */
  element: Element
  /** Its component name, the Paper layer name */
  name?: string
}

export interface CopyTargetOptions {
  /** Component name of the Design target, e.g. `Button` */
  name: string
  theme: InspectableTheme
  /** The Design tab Preview */
  preview: PreviewCombo
}

function isInside(element: PickElement, ancestor: PickElement) {
  for (let node: PickElement | null = element; node; node = node.parentElement) {
    if (node === ancestor) {
      return true
    }
  }
  return false
}

/** The page's instances of the target component (the playground Navbar left out), once each, in document order */
export function pageInstances<Element extends PickElement>(areas: Iterable<Element>, { name, theme }: Pick<CopyTargetOptions, 'name' | 'theme'>): PageInstance<Element>[] {
  const parts = themeParts(theme)
  const seen = new Set<PickInstance>()
  const instances: PageInstance<Element>[] = []
  for (const area of areas) {
    for (const element of Array.from(area.querySelectorAll('[data-slot]')) as Element[]) {
      const owner = findPick(element, { name, parts, area })?.owner
      if (!owner || seen.has(owner)) {
        continue
      }
      seen.add(owner)
      const root = instanceRoot<Element>(owner)
      if (root && root !== area && isInside(root, area)) {
        instances.push({ owner, root, area })
      }
    }
  }
  return instances
}

/** The outermost library instance around `instance` whose root holds the instance's root, inside the area */
export function outermostInstance<Element extends PickElement>({ owner, root, area }: PageInstance<Element>): CopyTarget<Element> {
  let target: CopyTarget<Element> = { element: root, name: instanceName(owner) }
  for (let instance = owner.parent ?? undefined; instance; instance = instance.parent ?? undefined) {
    if (!isLibraryComponent(instance)) {
      continue
    }
    const element = instanceRoot<Element>(instance)
    if (element && element !== area && isInside(element, area) && isInside(root, element)) {
      target = { element, name: instanceName(instance) }
    }
  }
  return target
}

/**
 * What "Copy element" copies: the first instance in document order whose combination matches the Preview, else the
 * first instance, taken at its outermost library instance; none when the page renders no instance.
 */
export function copyTarget<Element extends PickElement>(areas: Iterable<Element>, { name, theme, preview }: CopyTargetOptions): CopyTarget<Element> | undefined {
  const instances = pageInstances(areas, { name, theme })
  const match = instances.find(instance => matchesPreview(preview, pickPreview(theme, instance.owner, instance.root))) ?? instances[0]
  return match && outermostInstance(match)
}
