/**
 * Local cache for icon URLs (avoids repeated IPC calls).
 */
const iconUrlCache = new Map<string, string | null>()

const SAFE_ICON_PATH = /^\/?[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\.[A-Za-z0-9]+$/
const MAX_ICON_PATH_LENGTH = 256

/** Matches the backend validator: relative alphanumeric segments + extension, no traversal or URLs. */
export function isSafeIconPath(path: string): boolean {
  return path.length <= MAX_ICON_PATH_LENGTH && SAFE_ICON_PATH.test(path)
}

/**
 * Prefetches the icons for a list of paths.
 */
export async function prefetchIconUrls(paths: (string | null)[]): Promise<void> {
  const uniquePaths = [...new Set(paths.filter((p): p is string => Boolean(p) && isSafeIconPath(p!)))]
  if (uniquePaths.length === 0) return
  await window.api.icons.prefetch(uniquePaths)

  for (const path of uniquePaths) {
    const url = await window.api.icons.getUrl(path)
    if (url) iconUrlCache.set(path, url)
  }
}

/**
 * Converts an icon path into a URL (local if available, otherwise remote).
 * Uses the local cache when already resolved.
 */
export async function iconUrlAsync(path: string | null): Promise<string | null> {
  if (!path || !isSafeIconPath(path)) return null

  if (iconUrlCache.has(path)) {
    return iconUrlCache.get(path)!
  }

  const url = await window.api.icons.getUrl(path)
  if (url !== null) {
    iconUrlCache.set(path, url)
    return url
  }
  return fallbackIconUrl(path)
}

function fallbackIconUrl(path: string): string {
  if (path.startsWith('ui/') || path.startsWith('/ui/')) {
    const cleanPath = path.startsWith('/') ? path.slice(1) : path
    return `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(cleanPath)}&format=png`
  }
  return `https://xivapi.com${path}`
}

/**
 * Synchronous lookup: returns the cached local asset URL when known, otherwise
 * falls back to the remote XIVAPI URL for safe icon paths.
 */
export function iconUrl(path: string | null): string | null {
  if (!path || !isSafeIconPath(path)) return null

  if (iconUrlCache.has(path)) {
    return iconUrlCache.get(path)!
  }

  return fallbackIconUrl(path)
}
