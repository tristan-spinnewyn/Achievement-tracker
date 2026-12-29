import type { DifficultyLevel } from './types'

export interface DifficultyLevelMeta {
  key: DifficultyLevel
  label: string
  color: string
  stars: string
}

/** Display metadata aligned with the Rust classifier (src-tauri/src/services/difficulty/mod.rs). */
export const DIFFICULTY_LEVELS: readonly DifficultyLevelMeta[] = [
  { key: 'very_easy', label: 'Très facile', color: '#22c55e', stars: '⭐' },
  { key: 'easy', label: 'Facile', color: '#84cc16', stars: '⭐⭐' },
  { key: 'medium', label: 'Moyenne', color: '#eab308', stars: '⭐⭐⭐' },
  { key: 'hard', label: 'Difficile', color: '#f97316', stars: '⭐⭐⭐⭐' },
  { key: 'very_hard', label: 'Très difficile', color: '#ef4444', stars: '⭐⭐⭐⭐⭐' },
  { key: 'extreme', label: 'Extrême', color: '#93c5fd', stars: '⭐⭐⭐⭐⭐⭐' }
]

export const DIFFICULTY_BY_LEVEL = Object.fromEntries(
  DIFFICULTY_LEVELS.map((lvl) => [lvl.key, lvl])
) as Record<DifficultyLevel, DifficultyLevelMeta>
