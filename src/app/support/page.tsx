import Link from 'next/link'
import { PublicPage, PolicySection } from '@/components/shared/PublicPage'
import { publicMetadata, publicSite } from '@/lib/public-pages'

export const metadata = publicMetadata(
  'Help centre',
  'Get help with signing in, your subscription, payments, receipts and event tickets on OgaOS.',
  '/support',
)

const quickFixes = [
  { title: 'I forgot my password', detail: 'Reset it from the sign-in page. The link in the email works once and expires after a short time.', href: '/auth/forgot-password', action: 'Reset password' },
  { title: 'My plan has ended', detail: 'Sign in and open Subscription to renew. Your records stay safe while your plan is off.', href: '/dashboard/subscription', action: 'Open Subscription' },
  { title: 'I need to verify my email', detail: 'Check your spam folder first, then sign in to send a new verification email.', href: '/auth/login', action: 'Sign in' },
]

const topics = [
  {
    id: 'payments',
    title: 'Payments and subscriptions',
    points: [
      'Plans are paid through Paystack. After paying, your plan switches on within a few minutes.',
      'If money left your account but your plan did not change, email us the payment reference, the date and your account email.',
      'You can see your plan, its end date and what it includes on the Subscription page.',
    ],
  },
  {
    id: 'receipts',
    title: 'Receipts, invoices and customer emails',
    points: [
      'Receipts, invoices and tickets are sent from do-not-reply@ogaos.com, so replies to them are not read.',
      'Customers with a question about a purchase should contact the business they bought from.',
      'Add your logo in Settings so receipts, invoices and tickets carry your brand.',
    ],
  },
  {
    id: 'events',
    title: 'Event tickets',
    points: [
      'Buyers get their tickets straight after paying, with a link to download them again later.',
      'Ticket money goes to the bank account the business added, normally the next working day.',
      'Lost the ticket email? Open the payment link again or ask the event organiser to look up your order.',
    ],
  },
  {
    id: 'emails',
    title: 'Emails from OgaOS',
    points: [
      'support@ogaos.com: account and billing help. You can reply to these emails.',
      'customer@ogaos.com: news, new features and offers for OgaOS customers.',
      'do-not-reply@ogaos.com: sign-in codes, receipts, invoices, tickets and other automatic notices.',
      'OgaOS will never ask for your password, PIN, OTP or full card number by email.',
    ],
  },
]

export default function SupportPage() {
  return (
    <PublicPage
      eyebrow="Help centre"
      title="How can we help?"
      description="Quick fixes for the most common questions, and how to reach the OgaOS support team."
    >
      <div className="grid gap-4 md:grid-cols-3">
        {quickFixes.map((f) => (
          <section key={f.title} className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-6">
            <h2 className="text-lg font-semibold">{f.title}</h2>
            <p className="mb-6 mt-3 flex-1 text-sm leading-6 text-gray-300">{f.detail}</p>
            <Link
              href={f.href}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#1C35EA] px-4 text-sm font-semibold text-white hover:bg-[#162BC4]"
            >
              {f.action}
            </Link>
          </section>
        ))}
      </div>

      <div className="mt-8">
        {topics.map((t) => (
          <PolicySection key={t.id} id={t.id} title={t.title}>
            <ul className="list-disc space-y-2 pl-5">
              {t.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </PolicySection>
        ))}
      </div>

      <section className="mt-8 rounded-2xl border border-white/10 p-6 sm:p-8">
        <h2 className="text-xl font-semibold">Still need help?</h2>
        <p className="mt-3 leading-7 text-gray-300">
          Email us with your business name, account email and a short description of the problem. A screenshot helps;
          hide private customer details first.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#1C35EA] px-5 text-sm font-semibold text-white hover:bg-[#162BC4]"
            href={`mailto:${publicSite.supportEmail}?subject=${encodeURIComponent('OgaOS help request')}`}
          >
            Email {publicSite.supportEmail}
          </a>
          <Link
            href="/faqs"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white/20 px-5 text-sm font-semibold text-white hover:bg-white/5"
          >
            Read the FAQs
          </Link>
        </div>
      </section>
    </PublicPage>
  )
}
