'use client'

import { verifyPaymentReference } from '@/lib/api/subscription'
import { useQueryClient } from '@tanstack/react-query'
import { useSubscription } from '@/lib/hooks/useSubscription'
import { AlertCircle, Clock, Loader2, RefreshCw } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'

type Stage = 'verifying' | 'waiting' | 'pending' | 'failed' | 'error'

const POLL_MS = 3000
const MAX_ATTEMPTS = 30 // about 90 seconds before we stop checking automatically

/**
 * Outcomes where the payment may still succeed or has already succeeded.
 * The user must never be told "failed" for these; we keep checking instead.
 * 402 is kept for older backends that used it for "not completed yet".
 */
const STILL_CONFIRMING = new Set([
  'PAYMENT_PENDING',
  'PAYMENT_RECEIVED_PROCESSING',
  'PROVIDER_UNAVAILABLE',
  'SERVICE_UNAVAILABLE',
  'TIMEOUT',
  'OUTCOME_UNKNOWN',
  'INTERNAL_ERROR',
])

type VerifyError = {
  response?: { status?: number; data?: { message?: string; error?: { code?: string; message?: string } } }
}

function classify(err: unknown): { kind: 'retry' | 'failed' | 'error'; message?: string } {
  const e = err as VerifyError
  const res = e?.response
  // No response (network drop or timeout): the outcome is unknown, keep checking.
  if (!res || res.status === undefined) return { kind: 'retry' }
  const code = res.data?.error?.code
  const message = res.data?.error?.message ?? res.data?.message
  if (code === 'PAYMENT_FAILED') return { kind: 'failed', message }
  if ((code && STILL_CONFIRMING.has(code)) || (!code && (res.status === 402 || (res.status ?? 0) >= 500))) {
    return { kind: 'retry', message }
  }
  return { kind: 'error', message }
}

export default function SubscriptionCallbackContent() {
  const router = useRouter()
  const params = useSearchParams()
  const reference = params.get('reference')
  const { subscription, refetch } = useSubscription()
  const queryClient = useQueryClient()

  const [stage, setStage] = useState<Stage>('verifying')
  const [message, setMessage] = useState<string>()
  const [attempt, setAttempt] = useState(0)
  const [runId, setRunId] = useState(0) // bump to start checking again

  const refetchRef = useRef(refetch)
  useEffect(() => {
    refetchRef.current = refetch
  }, [refetch])

  useEffect(() => {
    if (!reference) {
      router.replace('/dashboard/subscription')
      return
    }
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined

    // Verify is idempotent on the backend: calling it again after success is
    // harmless, and if the webhook has not arrived yet it activates the plan.
    const check = async (n: number) => {
      if (cancelled) return
      setAttempt(n)
      try {
        await verifyPaymentReference({ reference })
        if (cancelled) return
        await refetchRef.current().catch(() => undefined)
        void queryClient.invalidateQueries({ queryKey: ['entitlements'] })
        router.replace('/dashboard/subscription/success')
      } catch (err) {
        if (cancelled) return
        const outcome = classify(err)
        if (outcome.kind === 'failed') {
          setMessage(outcome.message)
          setStage('failed')
          return
        }
        if (outcome.kind === 'error') {
          setMessage(outcome.message)
          setStage('error')
          return
        }
        if (n >= MAX_ATTEMPTS) {
          setMessage(outcome.message)
          setStage('pending')
          return
        }
        setStage('waiting')
        setMessage(outcome.message)
        timer = setTimeout(() => void check(n + 1), POLL_MS)
      }
    }

    setStage('verifying')
    void check(1)
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [reference, router, runId, queryClient])

  const checkAgain = useCallback(() => setRunId((n) => n + 1), [])

  const refLine = reference ? (
    <p className="mt-4 break-all font-mono text-xs text-gray-500">Payment reference: {reference}</p>
  ) : null

  if (stage === 'failed' || stage === 'error') {
    const failed = stage === 'failed'
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-white/10 bg-white/2 p-10 text-center oga-card">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10">
          <AlertCircle className="h-6 w-6 text-red-400" />
        </div>
        <h1 className="mt-5 text-2xl font-bold text-white">
          {failed ? 'Payment not completed' : 'We could not confirm this payment'}
        </h1>
        <p className="mt-2 text-sm text-gray-400">
          {message ??
            (failed
              ? 'We could not complete your payment. Please check your payment details or try another method.'
              : 'Please contact support with your payment reference.')}
        </p>
        {refLine}
        <div className="mt-8 flex justify-center gap-3">
          <button
            onClick={() => router.replace('/dashboard/subscription')}
            className="rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary/90"
          >
            {failed ? 'Try again' : 'Back to subscription'}
          </button>
          {!failed && (
            <button
              onClick={checkAgain}
              className="flex items-center gap-2 rounded-xl bg-white/10 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
            >
              <RefreshCw className="h-4 w-4" />
              Check again
            </button>
          )}
        </div>
      </div>
    )
  }

  if (stage === 'pending') {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-white/10 bg-white/2 p-10 text-center oga-card">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-500/20 bg-amber-500/10">
          <Clock className="h-6 w-6 text-amber-400" />
        </div>
        <h1 className="mt-5 text-2xl font-bold text-white">Your payment is still being confirmed</h1>
        <p className="mt-2 text-sm text-gray-400">
          {message ??
            'This can take a few minutes. You do not need to pay again. Your package will activate automatically once the payment is confirmed.'}
        </p>
        {refLine}
        <div className="mt-8 flex justify-center gap-3">
          <button
            onClick={checkAgain}
            className="flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary/90"
          >
            <RefreshCw className="h-4 w-4" />
            Check again
          </button>
          <button
            onClick={() => router.replace('/dashboard')}
            className="rounded-xl bg-white/10 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
          >
            Go to dashboard
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-white/10 bg-white/2 p-10 text-center oga-card">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
      <h1 className="mt-5 text-2xl font-bold text-white">
        {stage === 'verifying' ? 'Confirming your payment…' : 'Your payment is being confirmed…'}
      </h1>
      <p className="mt-2 text-sm text-gray-400">
        {stage === 'verifying'
          ? 'This usually takes a few seconds. Please keep this page open.'
          : 'You do not need to pay again. We will activate your package as soon as the payment is confirmed.'}
      </p>
      {refLine}
      <div className="mt-6 text-xs text-gray-600">
        Current package: <span className="font-medium capitalize">{subscription?.plan ?? 'free'}</span>
      </div>
      {stage === 'waiting' && (
        <p className="mt-8 text-[10px] text-gray-500">
          Check {attempt} of {MAX_ATTEMPTS}
        </p>
      )}
    </div>
  )
}
