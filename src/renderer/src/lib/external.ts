import { COLLECTION_BY_TYPE } from '@shared/collections'
import type { CollectionType } from '@shared/types'

const wikiSearch = (name: string): string =>
  `https://ffxiv.gamerescape.com/w/index.php?search=${encodeURIComponent(name)}`

/** External link for a collection item (FFXIV Collect when available, otherwise a wiki search). */
export function collectionExternalUrl(type: CollectionType, id: number, name: string): string {
  const p = COLLECTION_BY_TYPE[type]?.collectPath
  return p ? `https://ffxivcollect.com/${p}/${id}` : wikiSearch(name)
}

/** External link for an achievement. */
export function achievementExternalUrl(id: number): string {
  return `https://ffxivcollect.com/achievements/${id}`
}
