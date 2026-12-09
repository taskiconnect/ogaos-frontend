// Turns rendered tickets into a PNG (one ticket) or a PDF (all tickets, one
// per page). Libraries load only when the buyer taps download.

async function capture(node: HTMLElement, backdrop: string) {
  const { default: html2canvas } = await import('html2canvas-pro')
  return html2canvas(node, { scale: 3, backgroundColor: backdrop, useCORS: true })
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

const safe = (s: string) => s.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 60) || 'ticket'

export async function downloadTicketImage(node: HTMLElement, eventTitle: string, code: string, backdrop = '#E8EDF5') {
  const canvas = await capture(node, backdrop)
  const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Could not create the image'))), 'image/png'))
  save(blob, `${safe(eventTitle)}-${code}.png`)
}

export async function downloadTicketsPdf(nodes: HTMLElement[], eventTitle: string, backdrop = '#E8EDF5') {
  const { jsPDF } = await import('jspdf')
  let pdf: InstanceType<typeof jsPDF> | null = null
  for (const node of nodes) {
    const canvas = await capture(node, backdrop)
    // page = ticket size plus a margin, in points (1px at 3× ≈ 0.25pt)
    const margin = 18
    const w = canvas.width / 4 + margin * 2
    const h = canvas.height / 4 + margin * 2
    if (!pdf) pdf = new jsPDF({ unit: 'pt', format: [w, h], orientation: h > w ? 'portrait' : 'landscape', compress: true })
    else pdf.addPage([w, h], h > w ? 'portrait' : 'landscape')
    pdf.setFillColor(backdrop)
    pdf.rect(0, 0, w, h, 'F')
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', margin, margin, w - margin * 2, h - margin * 2)
  }
  if (pdf) save(pdf.output('blob'), `${safe(eventTitle)}-tickets.pdf`)
}
