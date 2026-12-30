/** Structured error returned by Tauri commands (`src-tauri/src/commands/error.rs`). */
export interface IpcError {
  code: 'invalid_input' | 'storage' | 'network' | 'external_service' | 'platform'
  message: string
}

function isIpcError(err: unknown): err is IpcError {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    'message' in err &&
    typeof (err as { code: unknown }).code === 'string' &&
    typeof (err as { message: unknown }).message === 'string'
  )
}

/** Turns a structured Tauri command error, Error instance, or raw value into display text. */
export function formatIpcError(err: unknown): string {
  if (isIpcError(err)) return err.message
  return String(err)
}
