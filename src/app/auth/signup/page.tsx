// app/auth/signup/page.tsx
'use client'

export const dynamic = 'force-dynamic'

import { AuthShell } from '@/components/auth/AuthShell'
import RegisterForm from './RegisterForm'

export default function SignUpPage() {
  return (
    <AuthShell mode="signup">
      <RegisterForm />
    </AuthShell>
  )
}
