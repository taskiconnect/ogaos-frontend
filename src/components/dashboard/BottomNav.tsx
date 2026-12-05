'use client'
import { OPEN_MENU_EVENT } from '@/components/dashboard/Sidebar'
import { useInbox } from '@/features/messages/useInbox'
import { cn } from '@/lib/utils'
import { ClipboardList, Home, Menu, Users, Zap } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

/** Phone navigation: the five places people go most, always one tap away. */
const ITEMS = [
  { label: 'Home', href: '/dashboard', icon: Home, match: (p: string) => p === '/dashboard' },
  { label: 'Records', href: '/dashboard/sales', icon: ClipboardList, match: (p: string) => /^\/dashboard\/(sales|invoices|expenses|debts)/.test(p) },
  { label: 'Sell', href: '/dashboard/sell', icon: Zap, match: (p: string) => p.startsWith('/dashboard/sell') },
  { label: 'Customers', href: '/dashboard/customers', icon: Users, match: (p: string) => p.startsWith('/dashboard/customers') },
]

export default function BottomNav() {
  const pathname = usePathname()
  const { unread } = useInbox()
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid h-16 grid-cols-5">
        {ITEMS.slice(0, 2).map((it) => (
          <NavItem key={it.href} {...it} active={it.match(pathname)} />
        ))}
        {/* Sell sits in the middle as the main action */}
        <li className="flex items-start justify-center">
          <Link
            href="/dashboard/sell"
            aria-current={ITEMS[2].match(pathname) ? 'page' : undefined}
            className="-mt-5 flex flex-col items-center gap-1 text-[11px] font-semibold text-blue-400"
          >
            <span className="grid size-14 place-items-center rounded-full bg-blue-600 text-white shadow-lg shadow-blue-600/30 ring-4 ring-background">
              <Zap className="size-6" fill="currentColor" />
            </span>
            Sell
          </Link>
        </li>
        <NavItem {...ITEMS[3]} active={ITEMS[3].match(pathname)} />
        <li>
          <button
            onClick={() => window.dispatchEvent(new Event(OPEN_MENU_EVENT))}
            className="relative flex h-full w-full flex-col items-center justify-center gap-1 text-[11px] text-muted-foreground"
          >
            <Menu className="size-5" />
            More
            {unread > 0 && <span className="absolute right-[30%] top-2.5 size-2 rounded-full bg-red-500" aria-label={`${unread} unread messages`} />}
          </button>
        </li>
      </ul>
    </nav>
  )
}

function NavItem({ label, href, icon: Icon, active }: { label: string; href: string; icon: React.ElementType; active: boolean }) {
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? 'page' : undefined}
        className={cn('flex h-full flex-col items-center justify-center gap-1 text-[11px]', active ? 'font-semibold text-blue-400' : 'text-muted-foreground')}
      >
        <Icon className="size-5" />
        {label}
      </Link>
    </li>
  )
}
