'use client'

import { useDownloadReport } from '@/features/reports/useDownloadReport'
import { changePct, listReports, naira } from '@/lib/api/reports'
import { useAuthStore } from '@/stores/authStore'
import { useQuery } from '@tanstack/react-query'
import { ArrowDownRight, ArrowUpRight, CalendarDays, Download, FileBarChart, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

type Filter = 'all' | 'weekly' | 'monthly'

export default function ReportsPage() {
  const role = useAuthStore((s) => s.user?.role)
  const [filter, setFilter] = useState<Filter>('all')
  const reports = useQuery({
    queryKey: ['reports', filter],
    queryFn: () => listReports(filter === 'all' ? undefined : filter),
    enabled: role === 'owner',
  })
  const { download, busy } = useDownloadReport()

  if (role && role !== 'owner')
    return (
      <main className="mx-auto max-w-3xl p-8">
        <h1 className="text-2xl font-semibold">Business summaries</h1>
        <p className="mt-3 text-muted-foreground">Only the business owner can see the weekly and monthly summaries.</p>
      </main>
    )

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-4 pb-24 sm:p-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Business summaries</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          A weekly summary arrives every Saturday at 11:55 pm, and a monthly one on the last day of each month. Open
          any summary or download it as a PDF.
        </p>
        <Link href="/dashboard/reports/monthly" className="mt-4 inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-white">
          Open the monthly report: every month side by side
        </Link>
      </header>

      <div className="flex gap-2" role="tablist" aria-label="Summary type">
        {(['all', 'weekly', 'monthly'] as const).map((f) => (
          <button
            key={f}
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-2 text-sm font-medium ${filter === f ? 'bg-blue-600 text-white' : 'border border-border text-muted-foreground hover:bg-muted'}`}
          >
            {f === 'all' ? 'All' : f === 'weekly' ? 'Weekly' : 'Monthly'}
          </button>
        ))}
      </div>

      {reports.isLoading && (
        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading summaries…
        </p>
      )}
      {reports.isError && (
        <p role="alert" className="rounded-xl border border-border p-4 text-sm">
          Summaries could not be loaded.{' '}
          <button className="text-blue-400" onClick={() => void reports.refetch()}>
            Try again
          </button>
        </p>
      )}
      {reports.data?.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center">
          <CalendarDays className="mx-auto mb-3 size-7 text-blue-400" />
          <p className="font-medium">Your first summary is on its way</p>
          <p className="mt-1 text-sm text-muted-foreground">
            It will appear here on Saturday at 11:55 pm. Keep recording your sales and expenses so it is complete.
          </p>
        </div>
      )}

      <ul className="space-y-3">
        {reports.data?.map((r) => {
          const pct = changePct(r.sales_total, r.previous_sales_total)
          return (
            <li key={r.id} className="rounded-2xl border border-border bg-card p-4 sm:p-5 oga-card">
              <div className="flex flex-wrap items-center gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-blue-500/10 text-blue-400">
                  <FileBarChart className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {r.label}
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {r.period_type}
                    </span>
                    {!r.seen && (
                      <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white">New</span>
                    )}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    {naira(r.sales_total)} from {r.sales_count} {r.sales_count === 1 ? 'sale' : 'sales'}
                    {pct !== null && (
                      <span className={`inline-flex items-center ${pct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {pct >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                        {Math.abs(pct)}%
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex w-full gap-2 sm:w-auto">
                  <Link
                    href={`/dashboard/reports/${r.id}`}
                    className="flex-1 rounded-xl bg-blue-600 px-4 py-2.5 text-center text-sm font-semibold text-white sm:flex-none"
                  >
                    View
                  </Link>
                  <button
                    onClick={() => void download(r.id)}
                    disabled={busy === r.id}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted disabled:opacity-60 sm:flex-none"
                  >
                    {busy === r.id ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
                    PDF
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </main>
  )
}
