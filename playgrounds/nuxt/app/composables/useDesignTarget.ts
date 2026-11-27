import { computed } from 'vue'
import { useRoute } from '#imports'
import { resolveDesignTarget } from '../utils/design-target'

// The component whose theme the Design tab edits, from the current `/components/*` route
export function useDesignTarget() {
  const route = useRoute()
  return computed(() => resolveDesignTarget(route.path))
}
