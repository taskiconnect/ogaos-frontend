'use client'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'

/** Light/dark switch. The choice is saved on this device and starts on light. */
export default function ThemeToggle({ className = '' }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme()
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  const dark = ready && resolvedTheme === 'dark'
  const item = (on: boolean) =>
    `grid size-8 place-items-center rounded-lg transition-colors ${on ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`
  return (
    <div role="group" aria-label="Theme" className={`flex gap-0.5 rounded-xl bg-muted p-0.5 ${className}`}>
      <button type="button" aria-label="Light mode" aria-pressed={!dark} onClick={() => setTheme('light')} className={item(!dark)}>
        <Sun className="size-4" />
      </button>
      <button type="button" aria-label="Dark mode" aria-pressed={dark} onClick={() => setTheme('dark')} className={item(dark)}>
        <Moon className="size-4" />
      </button>
    </div>
  )
}
