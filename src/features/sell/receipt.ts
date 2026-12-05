// Receipt text for sharing on WhatsApp. Opens WhatsApp with the message
// typed in; the business sends it from its own phone (free, no WhatsApp API).

export interface ReceiptLine {
  name: string
  quantity: number
  unitPrice: number // kobo
}

export interface ReceiptInfo {
  businessName: string
  receiptNumber: string
  date: Date
  lines: ReceiptLine[]
  discount: number // kobo
  total: number // kobo
  paid: number // kobo
  method: string
  customerName?: string
}

const naira = (kobo: number) => `₦${(kobo / 100).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`

export function receiptText(r: ReceiptInfo) {
  const lines = [
    `*${r.businessName}*`,
    `Receipt ${r.receiptNumber}`,
    r.date.toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' }),
    r.customerName ? `Customer: ${r.customerName}` : '',
    '',
    ...r.lines.map((l) => `${l.quantity} × ${l.name} — ${naira(l.unitPrice * l.quantity)}`),
    '',
    r.discount > 0 ? `Discount: -${naira(r.discount)}` : '',
    `*Total: ${naira(r.total)}*`,
    `Paid (${r.method}): ${naira(r.paid)}`,
    r.total - r.paid > 0 ? `Balance to pay: ${naira(r.total - r.paid)}` : '',
    '',
    'Thank you for your patronage!',
  ]
  return lines.filter((l, i, a) => !(l === '' && a[i - 1] === '')).filter((l) => l !== null).join('\n').replace(/\n{3,}/g, '\n\n').trim()
}

/** Nigerian numbers to international format for WhatsApp: 0803… → 234803… */
export function whatsappNumber(phone?: string | null) {
  if (!phone) return ''
  let d = phone.replace(/\D/g, '')
  if (d.startsWith('0') && d.length === 11) d = '234' + d.slice(1)
  if (d.length === 10 && /^[789]/.test(d)) d = '234' + d
  return d.length >= 11 ? d : ''
}

export function whatsappLink(text: string, phone?: string | null) {
  const n = whatsappNumber(phone)
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`
}
