// src/components/shared/BackgroundGrid.tsx
'use client'

import { cn } from '@/lib/utils'

interface BackgroundGridProps {
  className?: string
  overlayOpacity?: number
  /** @deprecated gridlines were removed; kept so existing callers compile */
  gridOpacity?: number
  /** @deprecated gridlines were removed; kept so existing callers compile */
  gridSize?: number
  children: React.ReactNode
}

export function BackgroundGrid({
  className,
  overlayOpacity = 0.32,
  children,
}: BackgroundGridProps) {
  return (
    <div className={cn('relative w-full h-full overflow-hidden isolate', className)}>
      {/* Soft radial overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(
            circle at 50% 25%,
            transparent 15%,
            rgba(250, 250, 250, ${overlayOpacity}) 65%
          )`,
        }}
      />

      {/* Light mode subtle fade */}
      <div className="dark:hidden absolute inset-0 bg-linear-to-b from-white/25 to-transparent pointer-events-none" />

      {/* Dark mode deeper fade */}
      <div className="hidden dark:block absolute inset-0 bg-linear-to-b from-black/50 to-transparent pointer-events-none" />

      {/* Content */}
      <div className="relative z-10 h-full">{children}</div>
    </div>
  )
}
