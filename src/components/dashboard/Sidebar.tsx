'use client'

import { SECTION_FEATURE } from '@/features/dashboard/PlanAccess'
import { useInbox } from '@/features/messages/useInbox'
import { useEntitlements } from '@/lib/hooks/useEntitlements'
import { logoutUser } from '@/lib/api/auth'
import { cn, getInitials } from '@/lib/utils'
import { useAuthStore } from '@/stores/authStore'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Ticket as TicketIcon,
  Zap,
  CalendarClock,
  Clock,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Landmark,
  LayoutDashboard,
  Mail,
  FileBarChart,
  LockKeyhole,
  LogOut,
  Menu,
  Package,
  Receipt,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Store,
  TrendingDown,
  UserCog,
  Users,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

/** The phone bottom bar's "More" button opens the side menu with this event. */
export const OPEN_MENU_EVENT = 'ogaos:open-menu'
import { toast } from 'sonner'

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
      { label: 'Summaries', href: '/dashboard/reports', icon: FileBarChart },
      { label: 'Messages', href: '/dashboard/messages', icon: Mail },
    ],
  },
  {
    label: 'Finance',
    items: [
      { label: 'Sell', href: '/dashboard/sell', icon: Zap },
      { label: 'Sales', href: '/dashboard/sales', icon: ShoppingCart },
      { label: 'Invoices', href: '/dashboard/invoices', icon: Receipt },
      { label: 'Expenses', href: '/dashboard/expenses', icon: TrendingDown },
      { label: 'Debts', href: '/dashboard/debts', icon: Landmark },
      { label: 'Monthly fees', href: '/dashboard/fees', icon: CalendarClock },
      { label: 'Events', href: '/dashboard/events', icon: TicketIcon },
    ],
  },
  {
    label: 'Catalogue',
    items: [
      { label: 'Products', href: '/dashboard/products', icon: Package },
      { label: 'Digital Store', href: '/dashboard/digital', icon: ShoppingBag },
      { label: 'Stores', href: '/dashboard/stores', icon: Store },
    ],
  },
  {
    label: 'People',
    items: [
      { label: 'Customers', href: '/dashboard/customers', icon: Users },
      { label: 'Staff', href: '/dashboard/staff', icon: UserCog },
      { label: 'Attendance', href: '/dashboard/attendance', icon: Clock },
      { label: 'Recruitment', href: '/dashboard/recruitment', icon: Briefcase },
    ],
  },
  {
    label: 'System',
    items: [
      { label: 'Subscription', href: '/dashboard/subscription', icon: CreditCard },
      { label: 'Settings', href: '/dashboard/settings', icon: Settings },
    ],
  },
]

interface NavItemProps {
  href: string
  icon: React.ElementType
  label: string
  collapsed: boolean
  active: boolean
  badge?: number
  locked?: boolean
}

function NavItem({ href, icon: Icon, label, collapsed, active, badge = 0, locked = false }: NavItemProps) {
  return (
    <Link
      href={href}
      title={collapsed ? label : undefined}
      className={cn(
        'relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group',
        active ? 'text-foreground font-semibold' : 'text-gray-400 hover:text-white hover:bg-white/5',
      )}
    >
      {active && (
        <motion.span
          layoutId="oga-nav-pill"
          transition={{ type: 'spring', stiffness: 420, damping: 36 }}
          className="absolute inset-0 -z-0 rounded-xl bg-card shadow-[0_1px_2px_rgba(16,24,40,.06),0_6px_16px_rgba(16,24,40,.06)] dark:border dark:border-white/10 dark:bg-white/8 dark:shadow-none"
        />
      )}

      <span className="relative z-10 shrink-0">
        <Icon className={cn('w-4 h-4', active ? 'text-primary' : '')} />
        {badge > 0 && collapsed && (
          <span className="absolute -right-1 -top-1 size-2 rounded-full bg-red-500" aria-hidden />
        )}
      </span>

      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.span
            initial={{ opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: 'auto' }}
            exit={{ opacity: 0, width: 0 }}
            transition={{ duration: 0.15 }}
            className="relative z-10 overflow-hidden whitespace-nowrap"
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>

      {locked && !collapsed && (
        <LockKeyhole className="relative z-10 ml-auto size-3.5 shrink-0 text-gray-600" aria-label="Not on your package" />
      )}

      {badge > 0 && !collapsed && (
        <span
          className="relative z-10 ml-auto grid h-5 min-w-5 place-items-center rounded-md bg-oga px-1.5 text-[10px] font-bold text-white"
          aria-label={`${badge} unread`}
        >
          {badge > 9 ? '9+' : badge}
        </span>
      )}

      {collapsed && (
        <span className="pointer-events-none absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-gray-900 border border-white/10 text-xs font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity z-50 shadow-xl text-white">
          {label}
        </span>
      )}
    </Link>
  )
}

function SidebarInner({ collapsed, onCollapse }: { collapsed: boolean; onCollapse?: () => void }) {
  const pathname = usePathname()
  const { user, clearAuth } = useAuthStore()
  const { unread } = useInbox()
  const ent = useEntitlements()
  const isLocked = (href: string) => {
    const section = SECTION_FEATURE[href.split('/')[2] ?? '']
    return !!section && !!ent.entitlements && !ent.has(section.feature)
  }
  const router = useRouter()

  const isActive = (href: string) =>
    href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(href)

  const handleLogout = async () => {
    try {
      await logoutUser()
    } catch {}
    clearAuth()
    toast.success('Logged out')
    router.push('/auth/login')
  }

  const displayName = user ? `${user.first_name ?? ''} ${user.last_name ?? ''}`.trim() : 'User'

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Logo */}
      <div
        className={cn(
          'flex items-center h-16 px-4 border-b border-transparent dark:border-white/8 shrink-0',
          collapsed ? 'justify-center' : 'justify-between',
        )}
      >
        {!collapsed && (
          <Link href="/dashboard" className="flex items-center gap-2.5" aria-label="OgaOS dashboard">
            {/* eslint-disable-next-line @next/next/no-img-element -- brand logo, a colour one for light and a white one for dark */}
            <img src="/brand/ogaos-logo-colour.svg" alt="OgaOS" className="h-9 w-auto object-contain dark:hidden" />
            {/* eslint-disable-next-line @next/next/no-img-element -- brand logo */}
            <img src="/brand/ogaos-logo-white.svg" alt="OgaOS" className="hidden h-9 w-auto object-contain dark:block" />
          </Link>
        )}

        {collapsed && (
          <Link href="/dashboard" aria-label="OgaOS dashboard">
            {/* eslint-disable-next-line @next/next/no-img-element -- static brand mark */}
            <img src="/android-chrome-192x192.png" alt="OgaOS" className="size-9 rounded-xl" />
          </Link>
        )}

        {onCollapse && (
          <button
            onClick={onCollapse}
            className="hidden md:flex w-6 h-6 items-center justify-center rounded-lg text-gray-500 hover:text-white hover:bg-white/8 transition-all"
          >
            {collapsed ? (
              <ChevronRight className="w-3.5 h-3.5" />
            ) : (
              <ChevronLeft className="w-3.5 h-3.5" />
            )}
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <AnimatePresence initial={false}>
              {!collapsed && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="px-3 mb-2 text-[10px] font-bold text-gray-600 uppercase tracking-[0.12em]"
                >
                  {group.label}
                </motion.p>
              )}
            </AnimatePresence>

            <div className="space-y-0.5">
              {group.items
                .filter(
                  (item) =>
                    user?.role === 'owner' ||
                    !['/dashboard/settings', '/dashboard/staff', '/dashboard/digital', '/dashboard/reports'].includes(
                      item.href,
                    ),
                )
                .map((item) => (
                  <NavItem
                    key={item.href}
                    href={item.href}
                    icon={item.icon}
                    label={item.label}
                    collapsed={collapsed}
                    active={isActive(item.href)}
                    badge={item.href === '/dashboard/messages' ? unread : 0}
                    locked={isLocked(item.href)}
                  />
                ))}
            </div>
          </div>
        ))}
      </nav>

      {/* User + Logout */}
      <div className="shrink-0 border-t border-black/5 dark:border-white/8 p-2 space-y-1">
        {!collapsed && (
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
              style={{ background: 'linear-gradient(135deg, #1c35ea 0%, #0b7a5e 100%)' }}
            >
              {getInitials(displayName)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-white truncate">{displayName}</p>
              <p className="text-xs text-gray-500 truncate capitalize">{user?.role ?? 'owner'}</p>
            </div>
          </div>
        )}

        <button
          onClick={handleLogout}
          className={cn(
            'flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-gray-400 hover:text-red-400 hover:bg-red-500/8 transition-all',
            collapsed ? 'justify-center' : '',
          )}
          title={collapsed ? 'Log out' : undefined}
        >
          <LogOut className="w-4 h-4 shrink-0" />

          <AnimatePresence initial={false}>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.15 }}
                className="overflow-hidden whitespace-nowrap"
              >
                Log out
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>
    </div>
  )
}

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    const open = () => setMobileOpen(true)
    window.addEventListener(OPEN_MENU_EVENT, open)
    return () => window.removeEventListener(OPEN_MENU_EVENT, open)
  }, [])
  // Close the phone menu after moving to another page.
  useEffect(() => setMobileOpen(false), [pathname])

  return (
    <>
      {/* Tablet trigger. Phones use the bottom bar's "More" button instead. */}
      <button
        onClick={() => setMobileOpen(true)}
        className="hidden md:flex lg:hidden fixed top-4 left-4 z-30 w-9 h-9 items-center justify-center rounded-xl bg-white/5 border border-white/10 text-gray-300 hover:text-white transition-all"
        aria-label="Open menu"
      >
        <Menu className="w-4 h-4" />
      </button>

      {/* Desktop sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 72 : 288 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="hidden lg:flex flex-col fixed top-0 left-0 bottom-0 z-20 bg-background dark:bg-[#0a0a0f] border-r border-transparent dark:border-white/8 overflow-hidden"
      >
        <SidebarInner collapsed={collapsed} onCollapse={() => setCollapsed((c) => !c)} />
      </motion.aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="lg:hidden fixed inset-0 bg-black/70 z-40 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />

            <motion.aside
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="lg:hidden fixed top-0 left-0 bottom-0 w-72 z-50 bg-background dark:bg-[#0a0a0f] border-r border-transparent dark:border-white/8"
            >
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-white hover:bg-white/8 transition-all"
              >
                <X className="w-4 h-4" />
              </button>

              <SidebarInner collapsed={false} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
