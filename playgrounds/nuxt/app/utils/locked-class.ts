import { pascalCase } from 'scule'
import type { SourceMapLike } from './theme-inspect'

/** `GET /api/theme-map`'s response with the helpers a locked row reads (see `server/utils/theme-source-map.ts`) */
export interface LockedMapLike extends SourceMapLike {
  helpers?: Record<string, { sharedWith: string[] }>
}

export interface LockedHint {
  /** Components whose theme imports the same helper, e.g. `InputNumber` */
  sharedWith: string[]
  /** 1-based line of the class in the theme file */
  line: number
}

/** What a locked row shows: the components sharing its helper and the theme line to open; `undefined` for an editable class */
export function lockedHint(map: LockedMapLike, cls?: { kind: string, line: number, helper?: string | null }): LockedHint | undefined {
  if (cls?.kind !== 'locked') {
    return
  }
  const ids = cls.helper ? map.helpers?.[cls.helper]?.sharedWith ?? [] : []
  return { sharedWith: ids.map(id => pascalCase(id.split('/').pop()!)), line: cls.line }
}
