'use client'

import { getMe, loginUser } from '@/lib/api/auth'
import { useAuthStore } from '@/stores/authStore'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { readNext } from '@/lib/safe-next'
import { formatWait, useWaitCountdown, waitSecondsFrom } from '@/lib/use-wait-countdown'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { authButtonStyle } from '@/components/auth/AuthShell'
import Link from 'next/link'

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

type LoginFormInput = z.infer<typeof loginSchema>

const inputClass =
  'pl-10 h-11 bg-white/5 border-white/10 text-white placeholder-gray-600 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl transition-all'
const labelClass = 'text-xs font-medium text-gray-400 uppercase tracking-wide'

function getRedirectPath(role: string, isPlatform: boolean): string {
  if (isPlatform) return '/admin/dashboard'
  if (role === 'owner') return '/dashboard'
  if (role === 'staff') return '/dashboard'
  return '/dashboard'
}

export default function LoginForm() {
  const router = useRouter()
  const { setUser, setAccessToken } = useAuthStore()
  const signedIn = useAuthStore((s) => s.isAuthenticated)

  // Already signed in and sent here with somewhere to go (for example a
  // package picked on the pricing page): go straight there.
  useEffect(() => {
    const next = readNext()
    if (signedIn && next) router.replace(next)
  }, [signedIn, router])

  const wait = useWaitCountdown()
  const [showPassword, setShowPassword] = useState(false)

  const form = useForm<LoginFormInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  const mutation = useMutation({
    mutationFn: loginUser,
    onSuccess: async (res) => {
      // Store access token so getMe can use it
      if (res.access_token) {
        setAccessToken(res.access_token)
      }

      try {
        // Fetch user profile to determine role + redirect
        const me = await getMe()
        setUser(me)

        toast.success('Welcome back!')

        const next = me.is_platform ? null : readNext()
        router.push(next ?? getRedirectPath(me.role, me.is_platform))
      } catch {
        // Login succeeded but /me failed — still redirect to a safe default
        toast.success('Welcome back!')
        router.push(readNext() ?? '/dashboard')
      }
    },
    onError: (err: any) => {
      const seconds = waitSecondsFrom(err)
      if (seconds) wait.start(seconds)
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Login failed. Check your credentials or network.'
      toast.error(message)
    },
    // Never resend a sign-in by itself: each try counts towards the lockout.
    retry: false,
  })

  const onSubmit = (data: LoginFormInput) => {
    mutation.mutate(data)
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="mb-8">
        <div className="mb-5 inline-flex size-12 items-center justify-center rounded-2xl" style={authButtonStyle}>
          <Lock className="size-5 text-white" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Sign in</h1>
        <p className="mt-1.5 text-sm text-gray-400">Welcome back. Enter your email and password to continue.</p>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="email" className={labelClass}>
            Email
          </Label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@business.com"
              className={inputClass}
              {...form.register('email')}
            />
          </div>
          {form.formState.errors.email && (
            <p className="text-xs text-red-400 mt-1">{form.formState.errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between items-center">
            <Label htmlFor="password" className={labelClass}>
              Password
            </Label>
            <Link
              href="/auth/forgot-password"
              className="text-xs text-primary hover:text-primary/80 transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="••••••••"
              className={`${inputClass} pr-11`}
              {...form.register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-gray-500 hover:text-white"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {form.formState.errors.password && (
            <p className="text-xs text-red-400 mt-1">{form.formState.errors.password.message}</p>
          )}
        </div>

        {wait.remaining > 0 && (
          <div role="status" className="rounded-lg border border-primary/30 bg-primary/10 px-4 py-3 text-sm text-blue-100">
            Too many attempts. You can try again in <strong>{formatWait(wait.remaining)}</strong>, or{' '}
            <Link href="/auth/forgot-password" className="underline">reset your password</Link> to sign in now.
          </div>
        )}

        <Button
          type="submit"
          disabled={mutation.isPending || wait.remaining > 0}
          className="w-full h-12 font-semibold rounded-xl text-white shadow-lg shadow-blue-900/30 transition-all hover:opacity-90 active:scale-[0.99]"
          style={authButtonStyle}
        >
          {mutation.isPending ? 'Signing in...' : 'Sign In'}
          <ArrowRight className="ml-2 w-4 h-4" />
        </Button>

        <p className="text-center text-sm text-gray-500 mt-4">
          Don&apos;t have an account?{' '}
          <Link
            href="/auth/signup"
            className="text-primary hover:text-primary/80 font-medium transition-colors"
          >
            Sign up for free
          </Link>
        </p>
      </form>
    </div>
  )
}
