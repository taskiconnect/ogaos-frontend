import Link from 'next/link'
import { PublicPage } from '@/components/shared/PublicPage'
import { publicMetadata } from '@/lib/public-pages'

export const metadata = {
  ...publicMetadata('Job application', 'Your job application on OgaOS.', '/assessment'),
  robots: { index: false, follow: false },
}

// Links to this page were sent to job applicants. The online skills test is
// not open, so the page confirms the application and explains what happens next.
export default function AssessmentPage() {
  return (
    <PublicPage
      eyebrow="Job application"
      title="Your application has been received"
      description="Thank you for applying. There is no online test to take for this role right now."
    >
      <section className="max-w-3xl space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-6 leading-7 text-gray-300 sm:p-8">
        <h2 className="text-xl font-semibold text-white">What happens next</h2>
        <p>The business you applied to will review your application. If you are shortlisted, they will contact you by email or phone using the details you gave.</p>
        <p>You do not need to do anything else. Keep an eye on your inbox, and check your spam folder too.</p>
      </section>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/recruit"
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#1C35EA] px-5 text-sm font-semibold text-white hover:bg-[#162BC4]"
        >
          See other open jobs
        </Link>
        <Link
          href="/support"
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white/20 px-5 text-sm font-semibold text-white hover:bg-white/5"
        >
          Get help
        </Link>
      </div>
    </PublicPage>
  )
}
