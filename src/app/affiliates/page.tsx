import Link from 'next/link'
import { PublicPage } from '@/components/shared/PublicPage'
import { AffiliateLanding } from '@/features/affiliate/Landing'
import { publicMetadata } from '@/lib/public-pages'

export const metadata = publicMetadata(
  'Affiliate programme',
  'Earn money by introducing business owners to OgaOS. Apply to become an OgaOS affiliate.',
  '/affiliates',
)

export default function AffiliatesPage() {
  return (
    <PublicPage
      eyebrow="Affiliate programme"
      title="Earn by sharing OgaOS"
      description="Introduce business owners to OgaOS and earn 50% of the first payment each one makes. Apply below; our team reviews every application."
    >
      <div className="-mt-4 mb-12 flex flex-wrap gap-3">
        <a href="#apply" className="inline-flex min-h-11 items-center rounded-xl bg-[#1C35EA] px-5 font-semibold text-white hover:bg-[#162BC4]">
          Apply now
        </a>
        <Link href="/affiliate/login" className="inline-flex min-h-11 items-center rounded-xl border border-white/20 px-5 font-semibold text-white hover:bg-white/5">
          Affiliate sign in
        </Link>
      </div>
      <AffiliateLanding />
    </PublicPage>
  )
}
