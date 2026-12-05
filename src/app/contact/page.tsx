import Link from 'next/link'
import { PublicPage } from '@/components/shared/PublicPage'
import { publicMetadata, publicSite } from '@/lib/public-pages'

export const dynamic = 'force-dynamic'
export const metadata = publicMetadata('Contact', 'Contact OgaOS support for account, subscription, billing and privacy questions.', '/contact')
const topics = [
  { title: 'Account support', subject: 'OgaOS account support', detail: 'Help signing in, verifying your email or using your business account.' },
  { title: 'Billing and subscriptions', subject: 'OgaOS billing enquiry', detail: 'Include your payment reference, payment date and account email.' },
  { title: 'Privacy and account deletion', subject: 'OgaOS privacy request', detail: 'Ask about your information, request a correction or discuss closing your account.' },
]

export default function ContactPage() {
  return <PublicPage title="Let’s talk about your business" description="Need help with OgaOS? Send us an email with the details so we can understand your request." eyebrow="Contact us">
    <div className="grid gap-4 md:grid-cols-3">
      {topics.map(topic => <section key={topic.title} className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="text-xl font-semibold">{topic.title}</h2>
        <p className="mb-6 mt-3 flex-1 text-sm leading-6 text-gray-300">{topic.detail}</p>
        <a className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#1C35EA] px-4 text-sm font-semibold text-white hover:bg-[#162BC4]" href={`mailto:${publicSite.supportEmail}?subject=${encodeURIComponent(topic.subject)}`}>Email support</a>
      </section>)}
    </div>
    <section className="mt-8 rounded-2xl border border-white/10 p-6 sm:p-8">
      <h2 className="text-xl font-semibold">Before you send</h2>
      <p className="mt-3 leading-7 text-gray-300">Include your business name, account email, the page you were using and a short description of the problem. If you attach a screenshot, hide private customer information.</p>
      <p className="mt-3 leading-7 text-gray-300">Never send passwords, payment PINs, OTPs or full card details.</p>
      <p className="mt-4 break-words">Email: <a className="text-[#9BAAFF] underline underline-offset-4" href={`mailto:${publicSite.supportEmail}`}>{publicSite.supportEmail}</a></p>
      <p className="mt-3 text-sm text-gray-400">The email buttons open your email application. You can also copy the address into your preferred email service.</p>
    </section>
    <Link href="/faqs" className="mt-6 inline-block text-[#9BAAFF] underline underline-offset-4">Browse frequently asked questions</Link>
  </PublicPage>
}
