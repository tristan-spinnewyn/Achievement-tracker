import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

function readConst(source: string, name: string): number {
  const match = source.match(new RegExp(`const\\s+${name}(?:\\s*:\\s*\\w+)?\\s*=\\s*(\\d+)`))
  if (!match) throw new Error(`Constant ${name} not found`)
  return Number(match[1])
}

describe('FFXIV reset schedule contract (TS <-> Rust)', () => {
  it('uses identical UTC reset constants in src/shared/resets.ts and src-tauri/src/shared/resets.rs', () => {
    const ts = readFileSync(resolve(process.cwd(), 'src/shared/resets.ts'), 'utf8')
    const rs = readFileSync(resolve(process.cwd(), 'src-tauri/src/shared/resets.rs'), 'utf8')

    expect(readConst(ts, 'DAILY_RESET_UTC_HOUR')).toBe(readConst(rs, 'DAILY_RESET_UTC_HOUR'))
    expect(readConst(ts, 'WEEKLY_RESET_UTC_HOUR')).toBe(readConst(rs, 'WEEKLY_RESET_UTC_HOUR'))
    expect(readConst(ts, 'WEEKLY_RESET_UTC_DAY')).toBe(readConst(rs, 'WEEKLY_RESET_DAY_FROM_SUNDAY'))
    expect(readConst(ts, 'SUPPLY_RESET_UTC_HOUR')).toBe(readConst(rs, 'SUPPLY_RESET_UTC_HOUR'))
  })
})
