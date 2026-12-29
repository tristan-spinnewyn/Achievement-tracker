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

describe('Tauri IPC contract (Rust lib.rs <-> TS api.ts)', () => {
  it('registers the exact same command names on both sides', () => {
    const libRs = readFileSync(resolve(process.cwd(), 'src-tauri/src/lib.rs'), 'utf8')
    const apiTs = readFileSync(resolve(process.cwd(), 'src/renderer/src/lib/api.ts'), 'utf8')

    expect(extractTsCommands(apiTs)).toEqual(extractRustCommands(libRs))
  })
})
