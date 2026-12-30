import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

function extractRustCommands(libRs: string): string[] {
  const match = libRs.match(/tauri::generate_handler!\[([\s\S]*?)\]/)
  if (!match) throw new Error('generate_handler! macro not found in lib.rs')
  return [...match[1].matchAll(/commands::[a-z0-9_]+::([a-z0-9_]+)/g)]
    .map((m) => m[1])
    .sort()
}

function extractTsCommands(apiTs: string): string[] {
  return [...apiTs.matchAll(/call(?:<[\s\S]*?>)?\(\s*'([a-z0-9_]+)'/g)]
    .map((m) => m[1])
    .sort()
}

function snakeToCamel(s: string): string {
  return s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())
}

/** Extracts serialized JSON field names of a Rust struct annotated with `rename_all = "camelCase"`. */
function extractRustStructFields(rustSource: string, structName: string): string[] {
  const match = rustSource.match(new RegExp(`pub struct ${structName}\\s*\\{([\\s\\S]*?)\\n\\}`))
  if (!match) throw new Error(`Rust struct ${structName} not found`)
  const fields: string[] = []
  let pendingRename: string | null = null
  let skipNext = false

  for (const rawLine of match[1].split('\n')) {
    const line = rawLine.trim()
    if (line.startsWith('#[serde(flatten)]')) {
      skipNext = true
      continue
    }
    const rename = line.match(/#\[serde\(rename\s*=\s*"([^"]+)"\)\]/)
    if (rename) {
      pendingRename = rename[1]
      continue
    }
    const field = line.match(/^pub\s+([a-z0-9_]+)\s*:/)
    if (field) {
      if (!skipNext) {
        fields.push(pendingRename ?? snakeToCamel(field[1]))
      }
      pendingRename = null
      skipNext = false
    }
  }
  return fields.sort()
}

/** Extracts declared property names of a TypeScript interface (own properties only). */
function extractTsInterfaceFields(tsSource: string, interfaceName: string): string[] {
  const match = tsSource.match(
    new RegExp(`export interface ${interfaceName}(?:\\s+extends\\s+\\w+)?\\s*\\{([\\s\\S]*?)\\n\\}`)
  )
  if (!match) throw new Error(`TS interface ${interfaceName} not found`)
  return match[1]
    .split('\n')
    .map((l) => l.trim())
    .map((l) => l.match(/^([a-zA-Z0-9_]+)\??\s*:/)?.[1])
    .filter((name): name is string => Boolean(name))
    .sort()
}

describe('Tauri IPC contract (Rust <-> TS)', () => {
  it('registers the exact same command names on both sides', () => {
    const libRs = readFileSync(resolve(process.cwd(), 'src-tauri/src/lib.rs'), 'utf8')
    const apiTs = readFileSync(resolve(process.cwd(), 'src/renderer/src/lib/api.ts'), 'utf8')

    expect(extractTsCommands(apiTs)).toEqual(extractRustCommands(libRs))
  })

  it.each([
    ['src-tauri/src/models/catalog.rs', 'Achievement'],
    ['src-tauri/src/models/views.rs', 'AchievementRow'],
    ['src-tauri/src/models/views.rs', 'DashboardData'],
    ['src-tauri/src/models/views.rs', 'CatalogStatus'],
    ['src-tauri/src/models/views.rs', 'SyncResult'],
    ['src-tauri/src/models/views.rs', 'CollectionItemRow'],
    ['src-tauri/src/models/collections.rs', 'CollectionItem'],
    ['src-tauri/src/models/settings.rs', 'Settings'],
    ['src-tauri/src/models/user.rs', 'RecurringTask'],
    ['src-tauri/src/models/backup.rs', 'AutoBackupInfo'],
    ['src-tauri/src/models/difficulty.rs', 'AchievementDifficulty'],
    ['src-tauri/src/models/difficulty.rs', 'DifficultyStats']
  ])('matches serialized DTO fields for %s :: %s', (rustFile, typeName) => {
    const rs = readFileSync(resolve(process.cwd(), rustFile), 'utf8')
    const ts = readFileSync(resolve(process.cwd(), 'src/shared/types.ts'), 'utf8')

    expect(extractTsInterfaceFields(ts, typeName)).toEqual(extractRustStructFields(rs, typeName))
  })
})
