'use client'
import { getReport, type ReportData } from '@/lib/api/reports'
import { useState } from 'react'
import { toast } from 'sonner'

/** Downloads a summary as PDF. The PDF library loads only on first use. */
export function useDownloadReport() {
  const [busy, setBusy] = useState<string | null>(null)
  const download = async (id: string, data?: ReportData) => {
    if (busy) return
    setBusy(id)
    try {
      const d = data ?? (await getReport(id)).data
      const { downloadReportPdf } = await import('./ReportPdf')
      await downloadReportPdf(d)
      toast.success('Your summary has been downloaded.')
    } catch {
      toast.error('We could not create the PDF. Please check your connection and try again.')
    } finally {
      setBusy(null)
    }
  }
  return { download, busy }
}
