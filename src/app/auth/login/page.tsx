'use client'

export const dynamic = 'force-dynamic'

// src/app/auth/login/page.tsx
import { AuthShell } from '@/components/auth/AuthShell'
import LoginForm from './LoginForm'

export default function LoginPage() {
  return (
    <AuthShell mode="login">
      <LoginForm />
    </AuthShell>
  )
}
