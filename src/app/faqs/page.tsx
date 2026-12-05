import Link from 'next/link'
import { PublicPage } from '@/components/shared/PublicPage'
import { publicMetadata } from '@/lib/public-pages'

export const metadata = publicMetadata('Frequently asked questions', 'Answers about OgaOS accounts, subscriptions, payments and business records.', '/faqs')
// Render on the server for each request; no client fetch is needed for the content.
export const dynamic = 'force-dynamic'

const groups = [
  {
    "title": "Getting started",
    "items": [
      {
        "question": "What is OgaOS?",
        "answer": "OgaOS brings everyday business records together, including sales, expenses, customers, debts, invoices, inventory and staff. Available features depend on your subscription and permissions."
      },
      {
        "question": "How do I create an account?",
        "answer": "Open the signup page and enter your personal details, business information and address. After submitting, follow the verification instructions sent to your email."
      },
      {
        "question": "I did not receive the verification email. What should I do?",
        "answer": "Check your spam folder and confirm that you entered the correct email address. Use the resend option on the verification screen. If you still need help, contact support."
      },
      {
        "question": "Can my staff use OgaOS?",
        "answer": "Staff access depends on your plan and the permissions assigned by the business owner. Use the staff section in your dashboard to manage access."
      }
    ]
  },
  {
    "title": "Subscriptions and payments",
    "items": [
      {
        "question": "Where can I see the current plans and prices?",
        "answer": "Check the subscription page inside your dashboard for the available plans, billing periods and current prices. Review the amount shown at checkout before paying."
      },
      {
        "question": "How do I renew an expired subscription?",
        "answer": "Sign in and open the subscription page to choose an available plan and complete payment. If renewal is unavailable or your payment is not reflected, contact support with your payment reference."
      },
      {
        "question": "I paid, but my subscription has not updated. What should I do?",
        "answer": "Keep your payment reference and check your subscription status again. Avoid making another payment while the first payment is being checked. Contact support with your account email, reference and payment date. Never send your PIN, password or OTP."
      }
    ]
  },
  {
    "title": "Business records and account help",
    "items": [
      {
        "question": "What is the difference between an invoice and a receipt?",
        "answer": "An invoice requests payment for goods or services. A receipt records a payment received. Check the customer details, amounts and outstanding balance before sharing either document."
      },
      {
        "question": "How do I record a customer paying an outstanding debt?",
        "answer": "Open the relevant debt record and record the payment against it. Confirm the amount and payment method, then check the updated balance. Do not record a second sale for repayment of the same debt."
      },
      {
        "question": "Are automated SMS and WhatsApp reminders available?",
        "answer": "SMS and WhatsApp reminders are currently paused. You can continue recording debts and payments in OgaOS."
      },
      {
        "question": "How do I reset my password?",
        "answer": "Use Forgot password on the sign-in page and enter the email address associated with your account. Follow the reset link sent to that address."
      },
      {
        "question": "How can I request account deletion?",
        "answer": "Contact support from your registered email address. State whether you want to close your personal account or delete an entire business. Ownership and the effect on shared business records must be checked before deletion."
      }
    ]
  }
]

export default function FAQPage() {
  return <PublicPage title="Frequently asked questions" description="A little clarity for your everyday business questions." eyebrow="Help centre">
    <div className="space-y-10">
      {groups.map(group => <section key={group.title}>
        <h2 className="mb-4 text-xl font-semibold">{group.title}</h2>
        <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.03] px-5 sm:px-6">
          {group.items.map(item => <details key={item.question} className="group py-5">
            <summary className="cursor-pointer rounded text-base font-medium leading-6 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9BAAFF]">{item.question}</summary>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-gray-300">{item.answer}</p>
          </details>)}
        </div>
      </section>)}
    </div>
    <div className="mt-10 rounded-2xl bg-[#1C35EA] p-6 sm:p-8">
      <h2 className="text-2xl font-semibold">Still need a hand?</h2>
      <p className="mt-2 text-white/90">Tell us what happened and we will help you find the next step.</p>
      <Link href="/contact" className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-white px-5 font-semibold text-[#1C35EA]">Contact support</Link>
    </div>
  </PublicPage>
}
