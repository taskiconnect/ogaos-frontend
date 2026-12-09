'use client'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { DocumentView, MessageButton } from '@/features/messages/document'
import { useInbox } from '@/features/messages/useInbox'
import { useDownloadReport } from '@/features/reports/useDownloadReport'
import { changePct, latestUnseenReport, markReportSeen, naira } from '@/lib/api/reports'
import { useEntitlements } from '@/lib/hooks/useEntitlements'
import { useAuthStore } from '@/stores/authStore'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDownRight, ArrowUpRight, Download, FileBarChart, Loader2, Megaphone } from 'lucide-react'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'

/**
 * One pop-up at a time on the dashboard:
 *   1. an OgaOS message the admin chose to show as a pop-up (until closed), then
 *   2. "your weekly/monthly summary is ready" for the owner (once per summary).
 * Closing marks it as seen; both stay available in Messages and Summaries.
 */
export default function DashboardPopups() {
  const role = useAuthStore((s) => s.user?.role)
  const pathname = usePathname()
  const router = useRouter()
  const qc = useQueryClient()
  const { messages, markRead } = useInbox()
  const ent = useEntitlements()
  const [closed, setClosed] = useState<Set<string>>(new Set())

  const popupMessage = messages.find((m) => m.popup && !m.read_at && !closed.has(m.id))
  const canSeeReports = role === 'owner' && ent.has('business_reports')
  const report = useQuery({
    queryKey: ['report-unseen'],
    queryFn: latestUnseenReport,
    enabled: canSeeReports,
    staleTime: 5 * 60_000,
  })
  const { download, busy } = useDownloadReport()

  const closeMessage = (id: string) => {
    setClosed((s) => new Set(s).add(id))
    markRead(id)
  }
  const closeReport = (id: string) => {
    setClosed((s) => new Set(s).add(id))
    void markReportSeen(id)
      .then(() => {
        void qc.invalidateQueries({ queryKey: ['report-unseen'] })
        void qc.invalidateQueries({ queryKey: ['reports'] })
      })
      .catch(() => undefined)
  }

  if (popupMessage) {
    return (
      <Dialog open onOpenChange={(open) => !open && closeMessage(popupMessage.id)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-blue-400">
            <Megaphone className="size-4" /> Message from OgaOS
          </div>
          <DialogTitle className="text-xl">{popupMessage.subject}</DialogTitle>
          <DialogDescription className="sr-only">Message from OgaOS</DialogDescription>
          <DocumentView document={popupMessage.document} />
          <MessageButton label={popupMessage.button_label} url={popupMessage.button_url} />
          <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              onClick={() => {
                closeMessage(popupMessage.id)
                router.push('/dashboard/messages')
              }}
              className="rounded-xl border border-border px-4 py-2.5 text-sm"
            >
              All messages
            </button>
            <button
              onClick={() => closeMessage(popupMessage.id)}
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Got it
            </button>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  const r = report.data
  if (!canSeeReports || !r || closed.has(r.id) || pathname?.startsWith(`/dashboard/reports/${r.id}`)) return null
  const pct = changePct(r.sales_total, r.previous_sales_total)
  const unit = r.period_type === 'monthly' ? 'month' : 'week'

  return (
    <Dialog open onOpenChange={(open) => !open && closeReport(r.id)}>
      <DialogContent className="sm:max-w-md">
        <span className="grid size-12 place-items-center rounded-2xl bg-blue-500/15 text-blue-400">
          <FileBarChart className="size-6" />
        </span>
        <DialogTitle className="text-xl">Your {r.period_type} summary is ready</DialogTitle>
        <DialogDescription>{r.label}</DialogDescription>
        <div className="rounded-2xl bg-muted/50 p-4">
          <p className="text-sm text-muted-foreground">Sales this {unit}</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight">{naira(r.sales_total)}</p>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            {r.sales_count} {r.sales_count === 1 ? 'sale' : 'sales'}
            {pct !== null && (
              <span className={`inline-flex items-center font-medium ${pct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {pct >= 0 ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
                {Math.abs(pct)}% on last {unit}
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <button
            onClick={() => {
              closeReport(r.id)
              router.push(`/dashboard/reports/${r.id}`)
            }}
            className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white"
          >
            View summary
          </button>
          <button
            onClick={async () => {
              await download(r.id)
              closeReport(r.id)
            }}
            disabled={!!busy}
            className="flex items-center justify-center gap-2 rounded-xl border border-border px-5 py-3 text-sm font-medium disabled:opacity-60"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
            Download PDF
          </button>
          <button onClick={() => closeReport(r.id)} className="py-2 text-sm text-muted-foreground hover:text-foreground">
            Later. I’ll find it under Summaries
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
