import Link from 'next/link'
import { Smartphone, Receipt, Wallet, Users, ArrowRight } from 'lucide-react'
import { PublicPage } from '@/components/shared/PublicPage'
import { publicMetadata } from '@/lib/public-pages'

export const dynamic = 'force-dynamic'
export const metadata = publicMetadata('Mobile App', 'Meet OgaOS mobile: your business records, customers and payments on your phone.', '/mobile-app')

// Set these server-side environment variables only after release URLs are confirmed.
// Blank or non-HTTPS values do not produce download buttons.
function releaseUrl(value: string | undefined): string | null {
  if (!value) return null
  try {
    const url = new URL(value.trim())
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null
  } catch { return null }
}

const features = [
  { icon: Receipt, title: 'Sales and receipts', description: 'Keep track of sales and review the records that matter to your business.' },
  { icon: Wallet, title: 'Debts and payments', description: 'Follow outstanding balances and record repayments against the right debt.' },
  { icon: Users, title: 'Customers and products', description: 'Find your customer details and product records while working away from your desk.' },
]

export default function MobileAppPage() {
  const androidUrl = releaseUrl(process.env.OGAOS_ANDROID_DOWNLOAD_URL)
  const iosUrl = releaseUrl(process.env.OGAOS_IOS_DOWNLOAD_URL)
  return <PublicPage title="Your business. Wherever you are." description="Meet OgaOS mobile — a simpler way to stay close to your everyday business records from your phone." eyebrow="OgaOS mobile app">
    <section aria-labelledby="mobile-account-title" className="grid overflow-hidden rounded-3xl border border-white/10 bg-[#101321] md:grid-cols-[1.4fr_1fr]">
      <div className="p-6 sm:p-9">
        <p className="mb-4 text-sm font-semibold text-[#9BAAFF]">One business. Connected across devices.</p>
        <h2 id="mobile-account-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">Your existing OgaOS account goes with you.</h2>
        <p className="mt-4 leading-7 text-gray-300">Use the same account you use on the web. The mobile app connects to OgaOS so you can work with your existing business records. Available tools depend on your plan and access permissions.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          {androidUrl && <a href={androidUrl} className="inline-flex min-h-12 items-center rounded-xl bg-[#1C35EA] px-5 font-semibold text-white hover:bg-[#162BC4]">Get the Android app <ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" /></a>}
          {iosUrl && <a href={iosUrl} className="inline-flex min-h-12 items-center rounded-xl border border-white/20 px-5 font-semibold text-white hover:bg-white/5">Get the iPhone app <ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" /></a>}
        </div>
        {!androidUrl && <p className="mt-4 text-sm text-gray-400">The Android download link will appear here when the public release is available.</p>}
        {!iosUrl && <p className="mt-2 text-sm text-gray-400">An iPhone download is not currently listed.</p>}
        <Link href="/auth/login" className="mt-5 inline-flex min-h-11 items-center text-sm font-semibold text-[#9BAAFF] underline underline-offset-4">Continue on the web</Link>
      </div>
      <div aria-hidden="true" className="flex min-h-56 flex-col items-center justify-center gap-5 bg-[#1C35EA] p-8 text-white">
        <Smartphone className="h-24 w-24" strokeWidth={1.2} />
        <p className="text-4xl font-bold tracking-tight">OgaOS</p>
        <p className="text-sm text-white/90">Business tools in your pocket.</p>
      </div>
    </section>
    <section aria-labelledby="mobile-tools-title" className="mt-12">
      <h2 id="mobile-tools-title" className="mb-5 text-2xl font-semibold">Keep everyday work moving</h2>
      <div className="grid gap-4 md:grid-cols-3">{features.map(({ icon: Icon, title, description }) => <div key={title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <Icon aria-hidden="true" className="mb-5 h-6 w-6 text-[#9BAAFF]" />
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="mt-3 text-sm leading-7 text-gray-300">{description}</p>
      </div>)}</div>
    </section>
    <section aria-labelledby="mobile-help-title" className="mt-10 flex flex-col justify-between gap-4 rounded-2xl border border-white/10 p-6 sm:flex-row sm:items-center">
      <div><h2 id="mobile-help-title" className="text-xl font-semibold">Need help getting started?</h2><p className="mt-2 text-sm leading-6 text-gray-300">Visit our FAQs or contact support for help with your account.</p></div>
      <Link href="/contact" className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border border-white/20 px-5 text-sm font-semibold hover:bg-white/5">Contact support</Link>
    </section>
  </PublicPage>
}
