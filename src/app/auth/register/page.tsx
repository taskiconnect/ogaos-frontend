import { redirect } from 'next/navigation'
import { loginForPlan } from '@/lib/safe-next'

// Older pricing links used /auth/register?plan=… . Send people to sign in,
// then on to the subscription page with that package picked.
export default async function RegisterRedirect({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const { plan } = await searchParams
  const code = (plan ?? '').toLowerCase()
  if (/^[a-z][a-z0-9_]{0,19}$/.test(code)) redirect(loginForPlan(code))
  redirect('/auth/login')
}
