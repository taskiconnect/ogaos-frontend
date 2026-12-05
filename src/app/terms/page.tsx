import Link from 'next/link'
import { PublicPage, PolicySection } from '@/components/shared/PublicPage'
import { publicMetadata, publicSite } from '@/lib/public-pages'

export const dynamic = 'force-dynamic'
export const metadata = publicMetadata('Terms of Service', 'The terms for using your OgaOS account and business tools.', '/terms')
const sections = [
  {
    "id": "agreement",
    "title": "1. Using OgaOS",
    "text": "These terms govern your use of OgaOS. By creating an account or using the service, you agree to these terms. If you act for a business, you must have authority to act on its behalf."
  },
  {
    "id": "accounts",
    "title": "2. Accounts and access",
    "text": "Provide accurate account and business information, keep your credentials confidential and manage the access you give to staff. Notify support if you suspect unauthorised access. You are responsible for activity carried out through access you authorise."
  },
  {
    "id": "service",
    "title": "3. Business records",
    "text": "OgaOS provides tools for recording and managing business information. You remain responsible for the accuracy of sales, payments, debts, inventory and other records you enter. Review invoices, receipts and reports before relying on or sharing them. Tax-related outputs do not replace professional tax or accounting advice."
  },
  {
    "id": "subscriptions",
    "title": "4. Plans, billing and renewal",
    "text": "Available features, limits, prices and billing periods are shown in your account and at checkout. Review these details before purchasing. Access to paid features depends on a valid subscription. Any automatic renewal arrangement must be disclosed when you authorise payment; these terms alone do not authorise recurring charges."
  },
  {
    "id": "billing-issues",
    "title": "5. Payment issues and refunds",
    "text": "If you believe you were charged incorrectly, contact support with your payment reference. Refund requests are assessed against the purchase details and applicable law. These terms do not remove any refund or consumer rights that cannot lawfully be excluded."
  },
  {
    "id": "acceptable-use",
    "title": "6. Acceptable use",
    "text": "Do not use OgaOS for fraud, unlawful sales, harassment, unauthorised access or sharing material you have no right to use. Do not attempt to bypass permissions, disrupt the service or access another business\u2019s private records. Only add customer and staff information when you have an appropriate lawful basis to do so."
  },
  {
    "id": "ownership",
    "title": "7. Your content and public information",
    "text": "You retain your rights in information and content you provide. You authorise OgaOS to process it as needed to operate the service. Ensure that you have permission to upload images, documents and other material. Information you choose to publish on business profiles, listings or stores may be accessible to the public."
  },
  {
    "id": "third-parties",
    "title": "8. Payments and third-party services",
    "text": "Payment processing and other connected services may be supplied by third parties under their own terms. OgaOS is not the seller of goods or services offered by independent businesses using the platform. Buyers and sellers remain responsible for their transactions and fulfilment obligations."
  },
  {
    "id": "availability",
    "title": "9. Availability and changes",
    "text": "The service may be interrupted by maintenance, technical failures or events outside our control. Keep copies of business records that you need for your own reporting obligations. Features may change over time; changes affecting an existing paid entitlement will be handled in accordance with the purchase terms and applicable law."
  },
  {
    "id": "closure",
    "title": "10. Suspension and account closure",
    "text": "Access may be restricted where necessary to address security threats, fraud, unlawful activity or a breach of these terms. You can request account or business closure through support. We may need to verify ownership and clarify how closure affects staff and shared records. Deletion is subject to applicable retention obligations."
  },
  {
    "id": "responsibility",
    "title": "11. Responsibility and disputes",
    "text": "Each party remains responsible for its obligations under applicable law. Nothing in these terms excludes liability or rights that cannot lawfully be excluded. Contact support first about a dispute so it can be investigated. Applicable Nigerian law governs these terms, without limiting mandatory rights or remedies available to you."
  },
  {
    "id": "contact",
    "title": "12. Contact and updates",
    "text": "Contact us through the Contact page for questions about these terms. Revised terms will be published on this page; material changes affecting your use will be communicated through an appropriate service channel."
  }
]

export default function Page() {
  return <PublicPage title="Terms of Service" description="The terms for using your OgaOS account and business tools." eyebrow="Policies">
    <p className="text-sm text-gray-400">Service: {publicSite.legalOperator}</p>
    <nav aria-label="On this page" className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
      <h2 className="mb-4 font-semibold">On this page</h2>
      <ul className="grid gap-3 text-sm sm:grid-cols-2">{sections.map(section => <li key={section.id}><a href={`#${section.id}`} className="text-[#9BAAFF] underline-offset-4 hover:underline">{section.title}</a></li>)}</ul>
    </nav>
    <article>{sections.map(section => <PolicySection key={section.id} id={section.id} title={section.title}><p>{section.text}</p></PolicySection>)}</article>
    <Link href="/contact" className="mt-6 inline-block text-[#9BAAFF] underline underline-offset-4">Contact OgaOS</Link>
  </PublicPage>
}
