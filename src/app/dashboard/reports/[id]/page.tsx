'use client'

import { ReportView } from '@/features/reports/ReportView'
import { useDownloadReport } from '@/features/reports/useDownloadReport'
import { getReport, markReportSeen } from '@/lib/api/reports'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Download, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect } from 'react'

export default function ReportPage() {
  const { id } = useParams<{ id: string }>()
  const qc = useQueryClient()
  const report = useQuery({ queryKey: ['report', id], queryFn: () => getReport(id) })
  const { download, busy } = useDownloadReport()

  useEffect(() => {
    if (!report.data) return
    void markReportSeen(id)
      .then(() => {
        void qc.invalidateQueries({ queryKey: ['reports'] })
        void qc.invalidateQueries({ queryKey: ['report-unseen'] })
      })
      .catch(() => undefined)
  }, [report.data, id, qc])

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4 pb-24 sm:p-8">
      <Link href="/dashboard/reports" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All summaries
      </Link>

      {report.isLoading && (
        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading summary…
        </p>
      )}
      {report.isError && (
        <p role="alert" className="rounded-xl border border-border p-4 text-sm">
          This summary could not be loaded.{' '}
          <button className="text-blue-400" onClick={() => void report.refetch()}>
            Try again
          </button>
        </p>
      )}

      {report.data && (
        <>
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[.2em] text-blue-400">
                {report.data.data.period.type === 'monthly' ? 'Monthly' : 'Weekly'} summary · {report.data.data.business.name}
              </p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{report.data.data.period.label}</h1>
            </div>
            <button
              onClick={() => void download(id, report.data.data)}
              disabled={!!busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60 sm:w-auto"
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
              Download PDF
            </button>
          </header>
          <ReportView data={report.data.data} />
        </>
      )}
    </main>
  )
}
