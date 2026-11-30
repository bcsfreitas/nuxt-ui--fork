import { useState } from '#imports'
import type { PreviewCombo } from '../utils/theme-inspect'

/** The Design tab's Preview, shared with the Navbar's "Copy element" so it copies the instance the panel shows */
export function useDesignPreview() {
  return useState<PreviewCombo>('design-tab-preview', () => ({}))
}

/** On while the pointer or keyboard focus is on "Copy element": the page outlines the instance it copies instead of a part */
export function useCopyHighlight() {
  return useState('copy-element-highlight', () => false)
}
