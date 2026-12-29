import { SYNCABLE_COLLECTIONS, type CollectionType } from './types'

export type CollectionView =
  | 'mounts'
  | 'minions'
  | 'orchestrion'
  | 'emotes'
  | 'faceaccessories'
  | 'fashion'
  | 'hairstyles'
  | 'bardings'
  | 'titles'
  | 'bluemagic'
  | 'beasts'
  | 'tripletriad'

export interface CollectionDefinition {
  type: CollectionType
  view: CollectionView
  /** Short label used in the sidebar and dashboard. */
  label: string
  /** Page heading in the collection view. */
  title: string
  /** Helper subtitle in the collection view. */
  lead: string
  icon: string
  /** FFXIV Collect URL segment when the site lists this collection. */
  collectPath?: string
  syncable: boolean
}

const syncableSet = new Set<CollectionType>(SYNCABLE_COLLECTIONS)

const rawDefinitions: Omit<CollectionDefinition, 'syncable'>[] = [
  {
    type: 'mount',
    view: 'mounts',
    label: 'Montures',
    title: 'Montures',
    lead: 'Coche, ou synchronise depuis ton Lodestone.',
    icon: '🐎',
    collectPath: 'mounts'
  },
  {
    type: 'minion',
    view: 'minions',
    label: 'Mascottes',
    title: 'Mascottes',
    lead: 'Coche, ou synchronise depuis ton Lodestone.',
    icon: '🐾',
    collectPath: 'minions'
  },
  {
    type: 'orchestrion',
    view: 'orchestrion',
    label: 'Orchestrion',
    title: 'Rouleaux d’orchestrion',
    lead: 'Suivi manuel : le Lodestone ne liste pas l’orchestrion.',
    icon: '🎵',
    collectPath: 'orchestrions'
  },
  {
    type: 'emote',
    view: 'emotes',
    label: 'Emotes',
    title: 'Emotes',
    lead: 'Coche, ou synchronise depuis ton Lodestone.',
    icon: '😄',
    collectPath: 'emotes'
  },
  {
    type: 'faceaccessory',
    view: 'faceaccessories',
    label: 'Accessoires de visage',
    title: 'Accessoires de visage',
    lead: 'Coche, ou synchronise depuis ton Lodestone.',
    icon: '👓'
  },
  {
    type: 'fashion',
    view: 'fashion',
    label: 'Accessoires de mode',
    title: 'Accessoires de mode',
    lead: 'Suivi manuel. Coche ce que tu possèdes.',
    icon: '🕶️',
    collectPath: 'fashions'
  },
  {
    type: 'hairstyle',
    view: 'hairstyles',
    label: 'Coiffures',
    title: 'Coiffures',
    lead: 'Suivi manuel. Coche ce que tu possèdes.',
    icon: '💇',
    collectPath: 'hairstyles'
  },
  {
    type: 'barding',
    view: 'bardings',
    label: 'Bardes',
    title: 'Bardes',
    lead: 'Suivi manuel. Coche ce que tu possèdes.',
    icon: '🛡️',
    collectPath: 'bardings'
  },
  {
    type: 'title',
    view: 'titles',
    label: 'Titres',
    title: 'Titres',
    lead: 'Suivi manuel. Coche ce que tu possèdes.',
    icon: '🎖️',
    collectPath: 'titles'
  },
  {
    type: 'spell',
    view: 'bluemagic',
    label: 'Magie bleue',
    title: 'Magie bleue',
    lead: 'Suivi manuel. Coche les sorts appris.',
    icon: '🔵',
    collectPath: 'spells'
  },
  {
    type: 'beast',
    view: 'beasts',
    label: 'Bestiaire (Dresseur)',
    title: 'Bestiaire de dresseur',
    lead: 'Suivi manuel. Coche les bêtes capturées.',
    icon: '🦁',
    collectPath: 'beasts'
  },
  {
    type: 'tripletriad',
    view: 'tripletriad',
    label: 'Triple Triade',
    title: 'Cartes de Triple Triade',
    lead: 'Suivi manuel. Coche les cartes obtenues.',
    icon: '🃏'
  }
]

export const COLLECTION_DEFINITIONS: readonly CollectionDefinition[] = rawDefinitions.map((d) => ({
  ...d,
  syncable: syncableSet.has(d.type)
}))

export const COLLECTION_BY_TYPE = Object.fromEntries(
  COLLECTION_DEFINITIONS.map((d) => [d.type, d])
) as Record<CollectionType, CollectionDefinition>

export const COLLECTION_BY_VIEW = Object.fromEntries(
  COLLECTION_DEFINITIONS.map((d) => [d.view, d])
) as Record<CollectionView, CollectionDefinition>

export function emptyCollectionCounts(): Record<CollectionType, number> {
  return Object.fromEntries(COLLECTION_DEFINITIONS.map((d) => [d.type, 0])) as Record<
    CollectionType,
    number
  >
}
