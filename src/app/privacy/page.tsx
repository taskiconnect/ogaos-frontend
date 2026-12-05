import Link from 'next/link'
import { PublicPage, PolicySection } from '@/components/shared/PublicPage'
import { publicMetadata, publicSite } from '@/lib/public-pages'

export const dynamic = 'force-dynamic'
export const metadata = publicMetadata('Privacy Policy', 'How information is used in OgaOS and how to contact us about your privacy.', '/privacy')
const sections = [
  {
    "id": "scope",
    "title": "1. Who this notice covers",
    "text": "This notice explains how OgaOS handles information relating to website visitors, account holders and people whose information is entered into the service. A business using OgaOS is responsible for its own decisions about customer and staff information. Contact that business about its handling of your data, or contact OgaOS about the platform\u2019s processing."
  },
  {
    "id": "information",
    "title": "2. Information used by the service",
    "text": "Information may include names, contact details, business addresses, account credentials, customer and staff records, sales and payment records, invoices, debts, uploaded content and support correspondence. Technical information such as IP addresses, browser details and request logs may be processed to operate and protect the service. The information involved depends on the features you use."
  },
  {
    "id": "purposes",
    "title": "3. Purposes and lawful bases",
    "text": "Account administration and requested services rely on contractual necessity where applicable. Security, fraud prevention and service reliability may rely on legitimate interests, balanced against your rights. Records may also be processed to comply with legal obligations. Where processing relies on consent, you may withdraw it without affecting the lawfulness of earlier processing."
  },
  {
    "id": "visibility",
    "title": "4. Public business information",
    "text": "Business profile details, listings and content you publish may be visible to visitors and search engines. Check what you publish and avoid including private customer or staff information in public content."
  },
  {
    "id": "providers",
    "title": "5. Service providers and disclosures",
    "text": "Operating the platform may require hosting, storage, email and payment providers to process relevant information. Information may also be disclosed where required by law or necessary to investigate misuse and protect legal rights. Payment providers handle payment information under their own privacy notices. Contact support for details of the providers relevant to your use."
  },
  {
    "id": "cookies",
    "title": "6. Cookies and browser storage",
    "text": "The service uses browser storage and cookies for functions such as sign-in sessions and preferences. Blocking necessary storage may prevent these functions from working. This notice does not itself grant consent for optional tracking; any optional tracking requiring consent must be disclosed and offered separately."
  },
  {
    "id": "retention",
    "title": "7. Retention and deletion",
    "text": "Retention depends on the type of record, the purpose for which it is needed, account status and applicable legal requirements. A deletion request may not remove records immediately where they must be retained for legal obligations, dispute resolution or security. Contact support for the retention period applicable to a particular category of information. Backup copies may follow a separate deletion cycle."
  },
  {
    "id": "transfers",
    "title": "8. International processing",
    "text": "Service providers may process information outside Nigeria. Where that happens, the transfer must have an appropriate legal basis and applicable safeguards. You can request information about relevant processing locations and safeguards through support."
  },
  {
    "id": "security",
    "title": "9. Account and information security",
    "text": "Security requires both platform controls and careful account use. Use a strong password, protect verification links and remove access that staff no longer need. No online service can guarantee absolute security. Report suspected unauthorised access promptly without sending passwords or payment credentials."
  },
  {
    "id": "rights",
    "title": "10. Your privacy rights",
    "text": "Subject to applicable law and relevant exceptions, you may request access, correction, deletion, restriction or portability of your personal information, object to processing, or withdraw consent where consent is the basis. We may need proportionate information to verify your identity. You may also raise a complaint with the Nigeria Data Protection Commission at ndpc.gov.ng."
  },
  {
    "id": "children",
    "title": "11. Children\u2019s information",
    "text": "OgaOS is intended for people authorised to manage business activities. Do not create an account if you cannot enter the relevant agreement. If you believe a child\u2019s information was provided improperly, contact support so the situation can be reviewed."
  },
  {
    "id": "changes",
    "title": "12. Contact and changes",
    "text": "Send privacy questions and requests through the Contact page. If this notice changes, the revised notice will be published here. Material changes will be communicated through an appropriate service channel."
  }
]

export default function Page() {
  return <PublicPage title="Privacy Policy" description="How information is used in OgaOS and how to contact us about your privacy." eyebrow="Policies">
    <p className="text-sm text-gray-400">Service: {publicSite.legalOperator}</p>
    <nav aria-label="On this page" className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
      <h2 className="mb-4 font-semibold">On this page</h2>
      <ul className="grid gap-3 text-sm sm:grid-cols-2">{sections.map(section => <li key={section.id}><a href={`#${section.id}`} className="text-[#9BAAFF] underline-offset-4 hover:underline">{section.title}</a></li>)}</ul>
    </nav>
    <article>{sections.map(section => <PolicySection key={section.id} id={section.id} title={section.title}><p>{section.text}</p></PolicySection>)}</article>
    <Link href="/contact" className="mt-6 inline-block text-[#9BAAFF] underline underline-offset-4">Contact OgaOS</Link>
  </PublicPage>
}
