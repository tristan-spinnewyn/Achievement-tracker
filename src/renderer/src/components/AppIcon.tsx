import { useEffect, useState } from 'react'
import { iconUrl, iconUrlAsync } from '../lib/icons'

interface AppIconProps {
  path: string | null
  className: string
  lazy?: boolean
}

/**
 * Renders an FFXIV icon, upgrading to the local Rust icon cache (`asset:`) once
 * resolved via IPC and hiding broken images cleanly.
 */
export default function AppIcon({ path, className, lazy = false }: AppIconProps) {
  const [src, setSrc] = useState<string | null>(() => iconUrl(path))

  useEffect(() => {
    let active = true
    setSrc(iconUrl(path))
    if (!path) return
    iconUrlAsync(path).then((resolved) => {
      if (active && resolved) setSrc(resolved)
    })
    return () => {
      active = false
    }
  }, [path])

  if (!src) return null

  return (
    <img
      src={src}
      loading={lazy ? 'lazy' : undefined}
      className={className}
      onError={(e) => {
        e.currentTarget.style.visibility = 'hidden'
      }}
    />
  )
}
