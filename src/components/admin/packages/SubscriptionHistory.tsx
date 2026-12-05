'use client'

import type { AuditEntry } from '@/lib/api/entitlements'

export function describeAction(action: string) {
  const [kind, key] = action.split(':')
  const words: Record<string, string> = {
    plan_updated: 'Package details changed',
    plan_entitlements_replaced: 'Package features changed',
    feature_updated: 'Feature changed',
    custom_configured: 'Custom package saved',
    custom_activated: 'Custom package activated',
    feature_suspended: 'Feature suspended',
    feature_reactivated: 'Feature reactivated',
    payment_activated: 'Paid and activated',
    coupon_activated: 'Activated with a full-discount coupon',
    admin_comp: 'Package granted by admin',
    admin_extend: 'Period extended by admin',
    admin_cancel: 'Cancelled by admin',
    grace_period_started: 'Grace period started',
    expired: 'Subscription expired',
    migrated_to_entitlements: 'Moved to the new package system',
  }
  return (words[kind] ?? kind.replace(/_/g, ' ')) + (key ? ` (${key})` : '')
}

export function HistoryList({ entries }: { entries: AuditEntry[] }) {
  if (entries.length === 0) return <p className="text-sm text-gray-400">No changes recorded yet.</p>
  return (
    <ol className="space-y-2">
      {entries.map((h) => (
        <li key={h.id} className="rounded-2xl border border-white/10 bg-white/2 p-4 text-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-medium">{describeAction(h.action)}</span>
            <span className="text-xs text-gray-500">{new Date(h.created_at).toLocaleString('en-NG')}</span>
          </div>
          <p className="mt-1 text-gray-400">
            {h.actor_type === 'admin' ? (h.actor_name ?? 'An admin') : h.actor_type === 'system' ? 'OgaOS (automatic)' : 'The business'}
            {h.plan_code && ` · ${h.plan_code}`}
            {h.reason && ` · “${h.reason}”`}
          </p>
        </li>
      ))}
    </ol>
  )
}
