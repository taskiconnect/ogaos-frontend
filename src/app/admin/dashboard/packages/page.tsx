'use client'

import {
  type Catalog,
  type CatalogFeature,
  type CatalogPlan,
  getCatalog,
  getCatalogHistory,
  koboToNaira,
  limitText,
  nairaToKobo,
  setPlanEntitlements,
  updateCatalogFeature,
  updateCatalogPlan,
} from '@/lib/api/entitlements'
import { HistoryList } from '@/components/admin/packages/SubscriptionHistory'
import { formatNaira } from '@/lib/utils/Utils'
import { useAdminAuthStore } from '@/stores/adminAuthStore'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { History, Layers, Loader2, Package, Pencil, X } from 'lucide-react'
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

type Tab = 'packages' | 'features' | 'history'

export default function PackagesPage() {
  const role = useAdminAuthStore((s) => s.user?.role)
  const canEdit = role === 'super_admin'
  const [tab, setTab] = useState<Tab>('packages')
  const catalog = useQuery({ queryKey: ['admin-catalog'], queryFn: getCatalog })

  return (
    <div className="min-h-screen bg-background text-white">
      <main className="space-y-6 p-4 pb-20 sm:p-6 lg:p-10">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Packages and features</h1>
          <p className="mt-1 text-sm text-gray-400">
            What each package includes, what it costs, and which features exist. The app reads these
            settings directly; no release is needed to change a package.
          </p>
          {!canEdit && (
            <p className="mt-3 text-sm text-amber-300">You can view these settings. Only super admins can change them.</p>
          )}
        </div>

        <div className="flex gap-2">
          {(
            [
              ['packages', 'Packages', Package],
              ['features', 'Features', Layers],
              ['history', 'Change history', History],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`${btn} flex items-center gap-2 ${tab === key ? 'bg-primary text-white' : 'border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10'}`}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>

        {catalog.isLoading && (
          <div className="flex items-center gap-2 p-10 text-sm text-gray-400">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading…
          </div>
        )}
        {catalog.isError && (
          <div className={card} role="alert">
            Package settings could not be loaded.{' '}
            <button className="text-primary" onClick={() => void catalog.refetch()}>
              Try again
            </button>
          </div>
        )}
        {catalog.data && tab === 'packages' && <PackagesTab catalog={catalog.data} canEdit={canEdit} />}
        {catalog.data && tab === 'features' && <FeaturesTab catalog={catalog.data} canEdit={canEdit} />}
        {tab === 'history' && <HistoryTab />}
      </main>
    </div>
  )
}

// ── Packages ───────────────────────────────────────────────────────────────────

function PackagesTab({ catalog, canEdit }: { catalog: Catalog; canEdit: boolean }) {
  const [editing, setEditing] = useState<CatalogPlan | null>(null)
  const [features, setFeatures] = useState<CatalogPlan | null>(null)
  const names = useMemo(() => Object.fromEntries(catalog.features.map((f) => [f.key, f])), [catalog])

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      {catalog.plans.map((p) => {
        const included = catalog.features.filter((f) => f.kind === 'feature' && f.key in p.includes)
        const limits = catalog.features.filter((f) => f.kind === 'limit' && f.key in p.includes)
        return (
          <section key={p.code} className={card}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold">
                  {p.name} <span className="text-xs font-normal text-gray-500">({p.code})</span>
                </h2>
                <p className="mt-1 text-sm text-gray-400">{p.description}</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold">{p.is_custom ? 'Per business' : formatNaira(koboToNaira(p.monthly_price))}</p>
                {!p.is_custom && <p className="text-xs text-gray-500">per month</p>}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <span className={`rounded-full px-2.5 py-1 ${p.is_public ? 'bg-emerald-500/15 text-emerald-300' : 'bg-white/10 text-gray-400'}`}>
                {p.is_public ? 'Offered at checkout' : 'Hidden from checkout'}
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-gray-300">
                Grace period: {p.grace_days} day{p.grace_days === 1 ? '' : 's'}
              </span>
            </div>

            {p.is_custom ? (
              <p className="mt-4 text-sm text-gray-400">
                Custom packages are built for each business from its page in Businesses.
              </p>
            ) : (
              <>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {included.map((f) => (
                    <span
                      key={f.key}
                      className={`rounded-lg border px-2 py-1 text-xs ${f.status === 'coming_soon' ? 'border-amber-500/30 text-amber-300' : 'border-white/10 text-gray-300'}`}
                    >
                      {f.name}
                      {f.status === 'coming_soon' && ' · soon'}
                    </span>
                  ))}
                </div>
                {limits.length > 0 && (
                  <p className="mt-3 text-xs text-gray-400">
                    {limits.map((l) => `${names[l.key]?.name}: ${limitText(p.includes[l.key])}`).join(' · ')}
                  </p>
                )}
              </>
            )}

            {canEdit && (
              <div className="mt-5 flex gap-2">
                <button onClick={() => setEditing(p)} className={`${btn} flex items-center gap-2 border border-white/10 bg-white/5 hover:bg-white/10`}>
                  <Pencil className="h-4 w-4" /> Price and visibility
                </button>
                {!p.is_custom && (
                  <button onClick={() => setFeatures(p)} className={`${btn} flex items-center gap-2 border border-white/10 bg-white/5 hover:bg-white/10`}>
                    <Layers className="h-4 w-4" /> Features and limits
                  </button>
                )}
              </div>
            )}
          </section>
        )
      })}
      {editing && <PlanDialog plan={editing} onClose={() => setEditing(null)} />}
      {features && <PlanFeaturesDialog plan={features} catalog={catalog} onClose={() => setFeatures(null)} />}
    </div>
  )
}

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 sm:p-10" role="dialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-2xl rounded-3xl border border-white/10 bg-[#0b0d14] p-6">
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

function ReasonField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="block space-y-1.5 text-sm">
      <span className="text-gray-300">Reason for this change</span>
      <input className={input} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Kept in the change history" />
    </label>
  )
}

function PlanDialog({ plan, onClose }: { plan: CatalogPlan; onClose: () => void }) {
  const qc = useQueryClient()
  const [name, setName] = useState(plan.name)
  const [description, setDescription] = useState(plan.description)
  const [price, setPrice] = useState(String(koboToNaira(plan.monthly_price)))
  const [isPublic, setIsPublic] = useState(plan.is_public)
  const [grace, setGrace] = useState(String(plan.grace_days))
  const [reason, setReason] = useState('')
  const priceChanged = nairaToKobo(Number(price)) !== plan.monthly_price

  const save = useMutation({
    mutationFn: () =>
      updateCatalogPlan(plan.code, {
        name,
        description,
        monthly_price: plan.is_custom ? undefined : nairaToKobo(Number(price)),
        is_public: plan.is_custom ? undefined : isPublic,
        grace_days: Number(grace),
        reason,
      }),
    onSuccess: (r) => {
      toast.success(r.message ?? 'Package updated successfully.')
      void qc.invalidateQueries({ queryKey: ['admin-catalog'] })
      void qc.invalidateQueries({ queryKey: ['public-plans'] })
      onClose()
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  return (
    <Dialog title={`Edit ${plan.name}`} onClose={onClose}>
      <div className="space-y-4">
        <label className="block space-y-1.5 text-sm">
          <span className="text-gray-300">Name</span>
          <input className={input} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span className="text-gray-300">Description</span>
          <input className={input} value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        {!plan.is_custom && (
          <label className="block space-y-1.5 text-sm">
            <span className="text-gray-300">Monthly price (₦)</span>
            <input className={input} type="number" min={0} step="50" value={price} disabled={plan.code === 'free'} onChange={(e) => setPrice(e.target.value)} />
            {priceChanged && (
              <span className="block text-xs text-amber-300">
                New price applies to new purchases and renewals. Periods already paid for are not affected.
              </span>
            )}
          </label>
        )}
        <label className="block space-y-1.5 text-sm">
          <span className="text-gray-300">Grace period after expiry (days, 0–30)</span>
          <input className={input} type="number" min={0} max={30} value={grace} onChange={(e) => setGrace(e.target.value)} />
        </label>
        {!plan.is_custom && plan.code !== 'free' && (
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
            Offer this package at checkout and on the pricing page
          </label>
        )}
        <ReasonField value={reason} onChange={setReason} />
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className={`${btn} border border-white/10 bg-white/5`}>
            Cancel
          </button>
          <button disabled={save.isPending || reason.trim().length < 3} onClick={() => save.mutate()} className={`${btn} bg-primary text-white`}>
            {save.isPending ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>
    </Dialog>
  )
}

type LimitState = { on: boolean; unlimited: boolean; value: string }

function PlanFeaturesDialog({ plan, catalog, onClose }: { plan: CatalogPlan; catalog: Catalog; onClose: () => void }) {
  const qc = useQueryClient()
  const usable = catalog.features.filter((f) => f.status !== 'retired')
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(usable.filter((f) => f.kind === 'feature' && f.key in plan.includes).map((f) => f.key)),
  )
  const [limits, setLimits] = useState<Record<string, LimitState>>(() =>
    Object.fromEntries(
      usable
        .filter((f) => f.kind === 'limit')
        .map((f) => {
          const v = plan.includes[f.key]
          return [f.key, { on: f.key in plan.includes, unlimited: v === null || v === -1, value: v != null && v >= 0 ? String(v) : '' }]
        }),
    ),
  )
  const [reason, setReason] = useState('')

  const save = useMutation({
    mutationFn: () => {
      const items: { feature_key: string; limit_value: number | null }[] = [...selected].map((k) => ({ feature_key: k, limit_value: null }))
      for (const [key, l] of Object.entries(limits)) {
        if (l.on) items.push({ feature_key: key, limit_value: l.unlimited ? -1 : Math.max(0, Math.floor(Number(l.value) || 0)) })
      }
      return setPlanEntitlements(plan.code, items, reason)
    },
    onSuccess: (r) => {
      toast.success(r.message ?? 'Package features updated successfully.')
      void qc.invalidateQueries({ queryKey: ['admin-catalog'] })
      void qc.invalidateQueries({ queryKey: ['public-plans'] })
      onClose()
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  const groups = usable
    .filter((f) => f.kind === 'feature')
    .reduce<Record<string, CatalogFeature[]>>((acc, f) => ((acc[f.category] ??= []).push(f), acc), {})

  return (
    <Dialog title={`${plan.name}: features and limits`} onClose={onClose}>
      <p className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
        Changes apply to every business on {plan.name} immediately. To protect a business that must keep
        something you remove, give it that feature from its own page first.
      </p>
      <div className="space-y-5">
        {Object.entries(groups).map(([category, fs]) => (
          <fieldset key={category}>
            <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">{category}</legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {fs.map((f) => (
                <label key={f.key} className="flex items-start gap-3 rounded-xl border border-white/10 p-3 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={selected.has(f.key)}
                    onChange={(e) =>
                      setSelected((prev) => {
                        const next = new Set(prev)
                        if (e.target.checked) next.add(f.key)
                        else next.delete(f.key)
                        return next
                      })
                    }
                  />
                  <span>
                    {f.name}
                    {f.status === 'coming_soon' && <span className="ml-1 text-xs text-amber-300">(coming soon)</span>}
                    <span className="block text-xs text-gray-500">{f.description}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        <fieldset>
          <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">Limits</legend>
          <div className="space-y-2">
            {usable
              .filter((f) => f.kind === 'limit')
              .map((f) => {
                const l = limits[f.key]
                const set = (patch: Partial<LimitState>) => setLimits((prev) => ({ ...prev, [f.key]: { ...prev[f.key], ...patch } }))
                return (
                  <div key={f.key} className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 p-3 text-sm">
                    <label className="flex min-w-48 flex-1 items-center gap-3">
                      <input type="checkbox" checked={l.on} onChange={(e) => set({ on: e.target.checked })} />
                      {f.name}
                    </label>
                    {l.on ? (
                      <>
                        <input
                          type="number"
                          min={0}
                          disabled={l.unlimited}
                          value={l.unlimited ? '' : l.value}
                          onChange={(e) => set({ value: e.target.value })}
                          className={`${input} w-28`}
                          aria-label={`${f.name} limit`}
                        />
                        <label className="flex items-center gap-2 text-xs text-gray-300">
                          <input type="checkbox" checked={l.unlimited} onChange={(e) => set({ unlimited: e.target.checked })} />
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
        <ReasonField value={reason} onChange={setReason} />
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className={`${btn} border border-white/10 bg-white/5`}>
            Cancel
          </button>
          <button disabled={save.isPending || reason.trim().length < 3} onClick={() => save.mutate()} className={`${btn} bg-primary text-white`}>
            {save.isPending ? 'Saving…' : 'Save package'}
          </button>
        </div>
      </div>
    </Dialog>
  )
}

// ── Features ───────────────────────────────────────────────────────────────────

function FeaturesTab({ catalog, canEdit }: { catalog: Catalog; canEdit: boolean }) {
  const [editing, setEditing] = useState<CatalogFeature | null>(null)
  return (
    <div className={`${card} overflow-x-auto p-0 sm:p-0`}>
      <table className="w-full text-left text-sm">
        <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-gray-500">
          <tr>
            <th className="p-4">Feature</th>
            <th className="p-4">Type</th>
            <th className="p-4">Status</th>
            <th className="p-4">Custom package price</th>
            <th className="p-4" />
          </tr>
        </thead>
        <tbody>
          {catalog.features.map((f) => (
            <tr key={f.key} className="border-b border-white/5">
              <td className="p-4">
                <p className="font-medium">{f.name}</p>
                <p className="text-xs text-gray-500">{f.key}</p>
              </td>
              <td className="p-4 text-gray-300">{f.kind === 'limit' ? 'Limit' : 'Feature'}</td>
              <td className="p-4">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs ${
                    f.status === 'available'
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : f.status === 'coming_soon'
                        ? 'bg-amber-500/15 text-amber-300'
                        : 'bg-white/10 text-gray-400'
                  }`}
                >
                  {f.status === 'coming_soon' ? 'Coming soon' : f.status === 'available' ? 'Available' : 'Retired'}
                </span>
              </td>
              <td className="p-4 text-gray-300">
                {f.kind === 'feature' ? (f.addon_monthly_price != null ? `${formatNaira(koboToNaira(f.addon_monthly_price))}/month` : 'Not set') : '—'}
              </td>
              <td className="p-4 text-right">
                {canEdit && (
                  <button onClick={() => setEditing(f)} className="text-primary hover:underline">
                    Edit
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {editing && <FeatureDialog feature={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

function FeatureDialog({ feature, onClose }: { feature: CatalogFeature; onClose: () => void }) {
  const qc = useQueryClient()
  const [name, setName] = useState(feature.name)
  const [description, setDescription] = useState(feature.description)
  const [status, setStatus] = useState(feature.status)
  const [price, setPrice] = useState(feature.addon_monthly_price != null ? String(koboToNaira(feature.addon_monthly_price)) : '')
  const [reason, setReason] = useState('')
  const save = useMutation({
    mutationFn: () =>
      updateCatalogFeature(feature.key, {
        name,
        description,
        status,
        addon_monthly_price: feature.kind === 'feature' ? (price.trim() === '' ? -1 : nairaToKobo(Number(price))) : undefined,
        reason,
      }),
    onSuccess: (r) => {
      toast.success(r.message ?? 'Feature updated successfully.')
      void qc.invalidateQueries({ queryKey: ['admin-catalog'] })
      void qc.invalidateQueries({ queryKey: ['public-plans'] })
      onClose()
    },
    onError: (e) => toast.error(errMsg(e)),
  })
  return (
    <Dialog title={`Edit ${feature.name}`} onClose={onClose}>
      <div className="space-y-4">
        <label className="block space-y-1.5 text-sm">
          <span className="text-gray-300">Name shown to customers</span>
          <input className={input} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span className="text-gray-300">Description</span>
          <input className={input} value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span className="text-gray-300">Status</span>
          <select className={input} value={status} onChange={(e) => setStatus(e.target.value as CatalogFeature['status'])}>
            <option value="available">Available: usable by packages that include it</option>
            <option value="coming_soon">Coming soon: shown in packages, not usable yet</option>
            <option value="retired">Retired: hidden and not usable</option>
          </select>
          {status === 'available' && feature.status === 'coming_soon' && (
            <span className="block text-xs text-amber-300">
              Only mark a feature available once its screens and API are released.
            </span>
          )}
        </label>
        {feature.kind === 'feature' && (
          <label className="block space-y-1.5 text-sm">
            <span className="text-gray-300">Suggested monthly price in Custom packages (₦, leave empty for none)</span>
            <input className={input} type="number" min={0} step="50" value={price} onChange={(e) => setPrice(e.target.value)} />
          </label>
        )}
        <ReasonField value={reason} onChange={setReason} />
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className={`${btn} border border-white/10 bg-white/5`}>
            Cancel
          </button>
          <button disabled={save.isPending || reason.trim().length < 3} onClick={() => save.mutate()} className={`${btn} bg-primary text-white`}>
            {save.isPending ? 'Saving…' : 'Save feature'}
          </button>
        </div>
      </div>
    </Dialog>
  )
}

// ── History ────────────────────────────────────────────────────────────────────

function HistoryTab() {
  const history = useQuery({ queryKey: ['admin-catalog-history'], queryFn: getCatalogHistory })
  if (history.isLoading) return <p className="text-sm text-gray-400">Loading history…</p>
  if (history.isError) return <p role="alert">History could not be loaded.</p>
  return <HistoryList entries={history.data ?? []} />
}
