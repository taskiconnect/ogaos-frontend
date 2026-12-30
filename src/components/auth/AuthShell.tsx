'use client'
import { Footer } from '@/components/shared/Footer'
import { LandingHeader } from '@/components/shared/LandingHeader'
import { motion } from 'framer-motion'
import { BarChart3, CheckCircle2, ShieldCheck, Smartphone, Users, Wallet } from 'lucide-react'
import type { ReactNode } from 'react'

const POINTS = {
  login: [
    { icon: BarChart3, title: 'See today at a glance', text: 'Sales, profit and what customers owe, the moment you sign in.' },
    { icon: Users, title: 'Your team, in order', text: 'Attendance, roles and staff access from one place.' },
    { icon: ShieldCheck, title: 'Locked down', text: 'Sign-in protection, encrypted connections and private data.' },
  ],
  signup: [
    { icon: Wallet, title: 'Every naira accounted for', text: 'Record sales, expenses and debts in seconds.' },
    { icon: Smartphone, title: 'Website and phone', text: 'Use OgaOS on your laptop and the Android app.' },
    { icon: CheckCircle2, title: 'Start in minutes', text: 'Create your account, verify your email, and you are in.' },
  ],
} as const

/** Sign in and sign up: brand panel on the left, the form on the right. */
export function AuthShell({ mode, children }: { mode: 'login' | 'signup'; children: ReactNode }) {
  const points = POINTS[mode]
  return (
    <div className="relative min-h-screen overflow-hidden bg-black text-white">
      <LandingHeader />
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(ellipse 60% 50% at 70% 35%, rgba(27,79,216,0.14) 0%, transparent 70%)' }}
      />
      <main className="relative z-10 mx-auto grid w-full max-w-6xl gap-8 px-5 pb-16 pt-28 lg:grid-cols-[1fr_1.05fr] lg:items-start lg:gap-12">
        <motion.aside
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="relative hidden overflow-hidden rounded-3xl bg-oga p-10 lg:sticky lg:top-28 lg:block"
        >
          <motion.div
            aria-hidden
            className="absolute -right-24 -top-24 size-72 rounded-full bg-white/10 blur-2xl"
            animate={{ scale: [1, 1.15, 1], opacity: [0.6, 0.9, 0.6] }}
            transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            aria-hidden
            className="absolute -bottom-28 -left-16 size-80 rounded-full bg-emerald-300/20 blur-3xl"
            animate={{ scale: [1.1, 1, 1.1] }}
            transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          />
          <div className="relative">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">OgaOS</p>
            <h2 className="mt-4 text-4xl font-bold leading-tight tracking-tight">
              {mode === 'login' ? 'Welcome back, Oga.' : 'Run your business like an Oga.'}
            </h2>
            <p className="mt-3 max-w-sm text-white/80">
              {mode === 'login'
                ? 'Pick up right where you left off. Your shop, your money, your team.'
                : 'One simple place for sales, stock, staff and money, made for Nigerian businesses.'}
            </p>
            <ul className="mt-10 space-y-6">
              {points.map(({ icon: Icon, title, text }, i) => (
                <motion.li
                  key={title}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 + i * 0.12, duration: 0.5 }}
                  className="flex gap-4"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/15 backdrop-blur">
                    <Icon className="size-5" />
                  </span>
                  <span>
                    <span className="block font-semibold">{title}</span>
                    <span className="block text-sm text-white/75">{text}</span>
                  </span>
                </motion.li>
              ))}
            </ul>
            <div className="mt-12 flex items-center gap-2 border-t border-white/15 pt-6 text-xs text-white/70">
              <ShieldCheck className="size-4" /> Protected by Cloudflare · Your data stays private
            </div>
          </div>
        </motion.aside>

        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut', delay: 0.1 }}
          className="w-full"
        >
          <div
            className="rounded-3xl border border-white/10 p-7 sm:p-10"
            style={{
              background: 'rgba(255,255,255,0.03)',
              backdropFilter: 'blur(16px)',
              boxShadow: '0 0 0 1px rgba(27,79,216,0.10), 0 24px 64px rgba(0,0,0,0.5)',
            }}
          >
            {children}
          </div>
        </motion.section>
      </main>
      <Footer />
    </div>
  )
}

/** The blue-to-mint button used on the sign-in and sign-up forms. */
export const authButtonStyle = { background: 'linear-gradient(135deg, #1C35EA 0%, #1B4FD8 55%, #0B7A5E 100%)' }
