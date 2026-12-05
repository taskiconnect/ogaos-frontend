'use client'

import { HistoryList } from '@/components/admin/packages/SubscriptionHistory'
import {
  type BusinessEntitlementsView,
  type Catalog,
  type CustomItem,
  configureCustomSubscription,
  getBusinessEntitlements,
  getBusinessSubscriptionHistory,
  getCatalog,
  koboToNaira,
  limitText,
  nairaToKobo,
  setBusinessFeatureState,
} from '@/lib/api/entitlements'
import { formatNaira } from '@/lib/utils/Utils'
import { useAdminAuthStore } from '@/stores/adminAuthStore'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, PauseCircle, PlayCircle, Settings2, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'

const card = 'rounded-3xl border border-white/10 bg-white/2 p-5 sm:p-6'
const input =
  'h-10 w-full rounded-xl border border-white/10 bg-white/5 px-3 text-sm text-white focus:border-primary/40 focus:outline-none'
const btn = 'rounded-xl px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50'

function errMsg(e: unknown) {
  const err = e as { response?: { data?: { message?: string } }; message?: string }
  return err?.response?.data?.message ?? err?.message ?? 'Something went wrong. Please try again.'
}

/**
 * The business's package and features on its admin page: what is on, what is
 * suspended, the Custom package builder and the change history.
 */
export default function BusinessPackagePanel({ businessId, businessName }: { businessId: string; businessName: string }) {
  const role = useAdminAuthStore((s) => s.user?.role)
  const canSuspend = role === 'super_admin'
  const canBuildCustom = role === 'super_admin' || role === 'finance'
  const view = useQuery({ queryKey: ['admin-business-entitlements', businessId], queryFn: () => getBusinessEntitlements(businessId) })
  const catalog = useQuery({ queryKey: ['admin-catalog'], queryFn: getCatalog })
  const history = useQuery({ queryKey: ['admin-business-sub-history', businessId], queryFn: () => getBusinessSubscriptionHistory(businessId) })
  const [toggling, setToggling] = useState<{ key: string; name: string; suspend: boolean } | null>(null)
  const [building, setBuilding] = useState(false)

  if (view.isLoading || catalog.isLoading)
    return (
      <div className={`${card} flex items-center gap-2 text-sm text-gray-400`}>
        <Loader2 className="h-4 w-4 animate-spin" /> Loading package…
      </div>
    )
  if (view.isError || catalog.isError || !view.data || !catalog.data)
    return (
      <div className={card} role="alert">
        Package details could not be loaded.{' '}
        <button className="text-primary" onClick={() => { void view.refetch(); void catalog.refetch() }}>
          Try again
        </button>
      </div>
    )

  const v = view.data
  const cat = catalog.data
  const e = v.entitlements
  const plan = cat.plans.find((p) => p.code === v.plan)
  const overrides = Object.fromEntries(v.overrides.map((o) => [o.feature_key, o]))
  const features = cat.features.filter((f) => f.kind === 'feature' && f.status !== 'retired')
  const limitFeatures = cat.features.filter((f) => f.kind === 'limit')

  const stateOf = (key: string) => {
    if (e.suspended?.includes(key)) return { label: 'Suspended', cls: 'bg-red-500/15 text-red-300' }
    if (e.features[key]) return overrides[key]?.enabled ? { label: 'On (added)', cls: 'bg-blue-500/15 text-blue-300' } : { label: 'On', cls: 'bg-emerald-500/15 text-emerald-300' }
    if (e.coming_soon?.includes(key)) return { label: 'Coming soon', cls: 'bg-amber-500/15 text-amber-300' }
    return { label: 'Off', cls: 'bg-white/10 text-gray-400' }
  }

  return (
    <section className="space-y-5">
      <div className={card}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Package and features</p>
            <h2 className="mt-1 text-xl font-semibold">
              {v.plan_name || v.plan}{' '}
              <span className={`ml-1 rounded-full px-2.5 py-1 text-xs ${e.active ? 'bg-emerald-500/15 text-emerald-300' : 'bg-yellow-500/15 text-yellow-300'}`}>
                {e.active ? (v.status === 'grace_period' ? 'In grace period' : 'Active') : 'Not active'}
              </span>
            </h2>
            {!e.active && v.plan !== 'free' && (
              <p className="mt-1 text-sm text-yellow-300">Paid features are off until this package is paid for or activated. Free features still work.</p>
            )}
            {v.current_period_end && (
              <p className="mt-1 text-sm text-gray-400">Current period ends {new Date(v.current_period_end).toLocaleDateString('en-NG', { dateStyle: 'medium' })}</p>
            )}
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold">{formatNaira(koboToNaira(v.monthly_price))}<span className="text-sm font-normal text-gray-500"> /month</span></p>
            {plan?.is_custom && (
              <p className="text-xs text-gray-400">
                Billed every {v.billing_period_months} month{v.billing_period_months === 1 ? '' : 's'} · {formatNaira(koboToNaira(v.period_total))} per period
              </p>
            )}
          </div>
        </div>

        {limitFeatures.some((l) => l.key in e.limits) && (
          <p className="mt-4 text-sm text-gray-300">
            {limitFeatures.filter((l) => l.key in e.limits).map((l) => `${l.name}: ${limitText(e.limits[l.key])}`).join(' · ')}
          </p>
        )}

        {canBuildCustom && (
          <button onClick={() => setBuilding(true)} className={`${btn} mt-5 flex items-center gap-2 bg-primary text-white`}>
            <Settings2 className="h-4 w-4" /> {v.plan === 'custom' ? 'Change Custom package' : 'Build a Custom package'}
          </button>
        )}
      </div>

      <div className={`${card} overflow-x-auto p-0 sm:p-0`}>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-gray-500">
            <tr>
              <th className="p-4">Feature</th>
              <th className="p-4">For this business</th>
              <th className="p-4" />
            </tr>
          </thead>
          <tbody>
            {features.map((f) => {
              const st = stateOf(f.key)
              const suspended = st.label === 'Suspended'
              const on = !!e.features[f.key]
              return (
                <tr key={f.key} className="border-b border-white/5">
                  <td className="p-4">{f.name}</td>
                  <td className="p-4">
                    <span className={`rounded-full px-2.5 py-1 text-xs ${st.cls}`}>{st.label}</span>
                  </td>
                  <td className="p-4 text-right">
                    {canSuspend && (suspended || on) && (
                      <button
                        onClick={() => setToggling({ key: f.key, name: f.name, suspend: !suspended })}
                        className={`inline-flex items-center gap-1.5 text-xs ${suspended ? 'text-emerald-300' : 'text-red-300'} hover:underline`}
                      >
                        {suspended ? <PlayCircle className="h-4 w-4" /> : <PauseCircle className="h-4 w-4" />}
                        {suspended ? 'Reactivate' : 'Suspend'}
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className={card}>
        <h3 className="mb-3 font-semibold">Subscription change history</h3>
        {history.isLoading ? <p className="text-sm text-gray-400">Loading…</p> : <HistoryList entries={history.data ?? []} />}
      </div>

      {toggling && (
        <SuspendDialog businessId={businessId} businessName={businessName} target={toggling} onClose={() => setToggling(null)} />
      )}
      {building && <CustomPackageDialog businessId={businessId} businessName={businessName} view={v} catalog={cat} onClose={() => setBuilding(false)} />}
    </section>
  )
}

function useRefreshBusiness(businessId: string) {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: ['admin-business-entitlements', businessId] })
    void qc.invalidateQueries({ queryKey: ['admin-business-sub-history', businessId] })
    void qc.invalidateQueries({ queryKey: ['admin-business', businessId] })
  }
}

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 sm:p-10" role="dialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-3xl rounded-3xl border border-white/10 bg-[#0b0d14] p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-gray-400 hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

function SuspendDialog({
  businessId,
  businessName,
  target,
  onClose,
}: {
  businessId: string
  businessName: string
  target: { key: string; name: string; suspend: boolean }
  onClose: () => void
}) {
  const refresh = useRefreshBusiness(businessId)
  const [reason, setReason] = useState('')
  const save = useMutation({
    mutationFn: () => setBusinessFeatureState(businessId, target.key, target.suspend, reason),
    onSuccess: (r) => {
      toast.success(r.message ?? (target.suspend ? 'Feature suspended successfully.' : 'Feature reactivated successfully.'))
      refresh()
      onClose()
    },
    onError: (e) => toast.error(errMsg(e)),
  })
  return (
    <Dialog title={`${target.suspend ? 'Suspend' : 'Reactivate'} ${target.name}`} onClose={onClose}>
      <p className="text-sm text-gray-300">
        {target.suspend
          ? `${businessName} will not be able to use ${target.name.toLowerCase()} until you reactivate it, whatever their package includes. Their records are kept.`
          : `${businessName} will be able to use ${target.name.toLowerCase()} again if their package includes it.`}
      </p>
      <label className="mt-4 block space-y-1.5 text-sm">
        <span className="text-gray-300">Reason</span>
        <input className={input} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Kept in the change history" />
      </label>
      <div className="mt-5 flex justify-end gap-2">
        <button onClick={onClose} className={`${btn} border border-white/10 bg-white/5`}>
          Cancel
        </button>
        <button
          disabled={save.isPending || reason.trim().length < 3}
          onClick={() => save.mutate()}
          className={`${btn} ${target.suspend ? 'bg-red-600' : 'bg-emerald-600'} text-white`}
        >
          {save.isPending ? 'Saving…' : target.suspend ? 'Suspend feature' : 'Reactivate feature'}
        </button>
      </div>
    </Dialog>
  )
}

type Row = { on: boolean; price: string }
type LimitRow = { on: boolean; unlimited: boolean; value: string }

function CustomPackageDialog({
  businessId,
  businessName,
  view,
  catalog,
  onClose,
}: {
  businessId: string
  businessName: string
  view: BusinessEntitlementsView
  catalog: Catalog
  onClose: () => void
}) {
  const refresh = useRefreshBusiness(businessId)
  const isCustom = view.plan === 'custom'
  const grants = Object.fromEntries(view.overrides.filter((o) => o.enabled).map((o) => [o.feature_key, o]))
  const features = catalog.features.filter((f) => f.kind === 'feature' && f.status !== 'retired')
  const limits = catalog.features.filter((f) => f.kind === 'limit')

  const [rows, setRows] = useState<Record<string, Row>>(() =>
    Object.fromEntries(
      features.map((f) => {
        const g = grants[f.key]
        const on = isCustom ? !!g : !!view.entitlements.features[f.key]
        const kobo = g?.monthly_price ?? f.addon_monthly_price
        return [f.key, { on, price: kobo != null ? String(koboToNaira(kobo)) : '' }]
      }),
    ),
  )
  const [limitRows, setLimitRows] = useState<Record<string, LimitRow>>(() =>
    Object.fromEntries(
      limits.map((l) => {
        const v = isCustom ? grants[l.key]?.limit_value : view.entitlements.limits[l.key]
        const present = isCustom ? l.key in grants : l.key in view.entitlements.limits
        return [l.key, { on: present && !l.key.endsWith('_per_month'), unlimited: v == null || v === -1, value: v != null && v >= 0 ? String(v) : '' }]
      }),
    ),
  )
  const [agreed, setAgreed] = useState(view.custom_monthly_price != null ? String(koboToNaira(view.custom_monthly_price)) : '')
  const [months, setMonths] = useState(String(view.billing_period_months || 1))
  const [activateNow, setActivateNow] = useState(false)
  const [reason, setReason] = useState('')

  const sum = useMemo(
    () => Object.values(rows).reduce((t, r) => (r.on && r.price.trim() !== '' ? t + (Number(r.price) || 0) : t), 0),
    [rows],
  )
  const monthly = agreed.trim() !== '' ? Number(agreed) || 0 : sum
  const selectedCount = Object.values(rows).filter((r) => r.on).length

  const save = useMutation({
    mutationFn: () => {
      const items: CustomItem[] = []
      for (const f of features) {
        const r = rows[f.key]
        if (r.on) items.push({ feature_key: f.key, limit_value: null, monthly_price: r.price.trim() === '' ? null : nairaToKobo(Number(r.price) || 0) })
      }
      for (const l of limits) {
        const r = limitRows[l.key]
        if (r.on) items.push({ feature_key: l.key, limit_value: r.unlimited ? -1 : Math.max(0, Math.floor(Number(r.value) || 0)), monthly_price: null })
      }
      return configureCustomSubscription(businessId, {
        items,
        monthly_price: agreed.trim() === '' ? null : nairaToKobo(Number(agreed) || 0),
        period_months: Number(months),
        activate_now: activateNow,
        reason,
      })
    },
    onSuccess: (r) => {
      toast.success(r.message ?? 'Custom package saved.')
      refresh()
      onClose()
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  return (
    <Dialog title={`Custom package for ${businessName}`} onClose={onClose}>
      <div className="space-y-6">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Features</legend>
          <p className="mb-3 text-xs text-gray-400">
            Tick only what this business is buying. Prices are per month; leave a price empty if it is included in the agreed total.
          </p>
          <div className="space-y-2">
            {features.map((f) => {
              const r = rows[f.key]
              const set = (patch: Partial<Row>) => setRows((prev) => ({ ...prev, [f.key]: { ...prev[f.key], ...patch } }))
              return (
                <div key={f.key} className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 p-3 text-sm">
                  <label className="flex min-w-56 flex-1 items-center gap-3">
                    <input type="checkbox" checked={r.on} onChange={(e) => set({ on: e.target.checked })} />
                    <span>
                      {f.name}
                      {f.status === 'coming_soon' && <span className="ml-1 text-xs text-amber-300">(coming soon)</span>}
                    </span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-gray-400">
                    ₦
                    <input
                      type="number"
                      min={0}
                      step="50"
                      disabled={!r.on}
                      value={r.price}
                      onChange={(e) => set({ price: e.target.value })}
                      className={`${input} w-28`}
                      aria-label={`${f.name} monthly price`}
                    />
                    /month
                  </label>
                </div>
              )
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Limits</legend>
          <div className="space-y-2">
            {limits.map((l) => {
              const r = limitRows[l.key]
              const set = (patch: Partial<LimitRow>) => setLimitRows((prev) => ({ ...prev, [l.key]: { ...prev[l.key], ...patch } }))
              return (
                <div key={l.key} className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 p-3 text-sm">
                  <label className="flex min-w-56 flex-1 items-center gap-3">
                    <input type="checkbox" checked={r.on} onChange={(e) => set({ on: e.target.checked })} />
                    {l.name}
                  </label>
                  {r.on ? (
                    <>
                      <input
                        type="number"
                        min={0}
                        disabled={r.unlimited}
                        value={r.unlimited ? '' : r.value}
                        onChange={(e) => set({ value: e.target.value })}
                        className={`${input} w-28`}
                        aria-label={`${l.name} limit`}
                      />
                      <label className="flex items-center gap-2 text-xs text-gray-300">
                        <input type="checkbox" checked={r.unlimited} onChange={(e) => set({ unlimited: e.target.checked })} />
                        Unlimited
                      </label>
                    </>
                  ) : (
                    <span className="text-xs text-gray-500">Not limited</span>
                  )}
                </div>
              )
            })}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5 text-sm">
            <span className="text-gray-300">Agreed monthly total (₦), optional</span>
            <input className={input} type="number" min={0} step="50" value={agreed} onChange={(e) => setAgreed(e.target.value)} placeholder={`Sum of features: ${formatNaira(sum)}`} />
          </label>
          <label className="block space-y-1.5 text-sm">
            <span className="text-gray-300">Billing period</span>
            <select className={input} value={months} onChange={(e) => setMonths(e.target.value)}>
              {[1, 3, 6, 12, 24].map((m) => (
                <option key={m} value={m}>
                  {m} month{m === 1 ? '' : 's'}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-400">Monthly price</span>
            <span className="font-semibold">{formatNaira(monthly)}</span>
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-gray-400">Per billing period ({months} month{months === '1' ? '' : 's'})</span>
            <span className="text-lg font-bold">{formatNaira(monthly * Number(months))}</span>
          </div>
        </div>

        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-1" checked={activateNow} onChange={(e) => setActivateNow(e.target.checked)} />
          <span>
            Activate now for {months} month{months === '1' ? '' : 's'}
            <span className="block text-xs text-gray-400">
              Tick this only if the business has paid another way (for example a bank transfer to Taski) or you are giving this period free.
              Leave it unticked and the business pays the price above from their subscription page.
            </span>
          </span>
        </label>

        <label className="block space-y-1.5 text-sm">
          <span className="text-gray-300">Reason</span>
          <input className={input} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Kept in the change history" />
        </label>

        {!activateNow && monthly <= 0 && (
          <p className="text-sm text-amber-300">Set a price, or the business will not be able to pay for this package.</p>
        )}

        <div className="flex justify-end gap-2">
          <button onClick={onClose} className={`${btn} border border-white/10 bg-white/5`}>
            Cancel
          </button>
          <button
            disabled={save.isPending || reason.trim().length < 3 || selectedCount === 0}
            onClick={() => save.mutate()}
            className={`${btn} bg-primary text-white`}
          >
            {save.isPending ? 'Saving…' : activateNow ? 'Save and activate' : 'Save package'}
          </button>
        </div>
      </div>
    </Dialog>
  )
}
