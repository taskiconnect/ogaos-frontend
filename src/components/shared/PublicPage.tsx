import type { ReactNode } from 'react'
import Link from 'next/link'
import { LandingHeader } from '@/components/shared/LandingHeader'
import { Footer } from '@/components/shared/Footer'

export function PublicPage({ title, description, eyebrow = 'OgaOS', children }: {
  title: string; description: string; eyebrow?: string; children: ReactNode
}) {
  return (
    <div className="min-h-screen bg-black text-white">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:p-4 focus:text-black">Skip to content</a>
      <LandingHeader />
      <main id="main-content" className="mx-auto max-w-5xl px-5 pb-20 pt-32 sm:px-8 sm:pt-36">
        <header className="mb-10 max-w-3xl border-b border-white/10 pb-8">
          <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-[#9BAAFF]">{eyebrow}</p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
          <p className="mt-5 text-base leading-7 text-gray-300 sm:text-lg">{description}</p>
        </header>
        {children}
        <nav aria-label="Help and policies" className="mt-12 flex flex-wrap gap-x-6 gap-y-3 border-t border-white/10 pt-6 text-sm text-gray-300">
          <Link className="underline underline-offset-4 hover:text-white" href="/faqs">FAQs</Link>
          <Link className="underline underline-offset-4 hover:text-white" href="/terms">Terms of Service</Link>
          <Link className="underline underline-offset-4 hover:text-white" href="/privacy">Privacy Policy</Link>
          <Link className="underline underline-offset-4 hover:text-white" href="/contact">Contact</Link>
        </nav>
      </main>
      <Footer />
    </div>
  )
}

export function PolicySection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-28 space-y-3 border-b border-white/10 py-7 last:border-0">
    <h2 id={`${id}-title`} className="text-xl font-semibold text-white">{title}</h2>
    <div className="space-y-3 text-base leading-7 text-gray-300">{children}</div>
  </section>
}
