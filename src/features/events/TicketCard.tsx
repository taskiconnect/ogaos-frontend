'use client'
import { eventDate, eventTime, naira } from '@/lib/api/events'
import QRCode from 'qrcode'
import { forwardRef, useEffect, useState } from 'react'

/**
 * Style A ("Classic") ticket: business logo and full name in a blue band,
 * the event, the holder, and a stub with the QR code and ticket code.
 * Drawn at a fixed 340px width (fits every phone) so it looks the same on every phone and in
 * the downloaded image (captured at 3×).
 */
export interface TicketCardProps {
  businessName: string
  businessLogo: string | null
  eventTitle: string
  startsAt: string
  venue: string
  holderName: string
  typeName: string
  seq: number
  of: number
  price?: number | null
  code: string
  reference?: string
  status?: 'valid' | 'used' | 'cancelled'
  /** groups this ticket comes with, e.g. Food, Drinks */
  includes?: string[] | null
  /** colour behind the ticket, used for the tear-line notches */
  backdrop?: string
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')

export const TicketCard = forwardRef<HTMLDivElement, TicketCardProps>(function TicketCard(p, ref) {
  const [qr, setQr] = useState('')
  const [logoOk, setLogoOk] = useState(true)
  const backdrop = p.backdrop ?? '#E8EDF5'
  useEffect(() => {
    QRCode.toDataURL(p.code, { margin: 1, width: 360, errorCorrectionLevel: 'M', color: { dark: '#0F172A', light: '#FFFFFF' } })
      .then(setQr)
      .catch(() => setQr(''))
  }, [p.code])

  return (
    <div ref={ref} className="relative w-[340px] shrink-0 overflow-hidden rounded-[18px] bg-white text-[#0F172A] shadow-[0_14px_30px_rgba(15,23,42,0.14)]" style={{ fontFamily: 'Inter, "Segoe UI", Arial, sans-serif' }}>
      {p.status && p.status !== 'valid' && (
        <div className="absolute right-3 top-3 z-10 rounded-full bg-[#0F172A]/85 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
          {p.status === 'used' ? 'Used' : 'Cancelled'}
        </div>
      )}
      <div className="flex items-center gap-3 bg-[#2563EB] px-5 py-5">
        <div className="flex size-[52px] shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-white">
          {p.businessLogo && logoOk ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.businessLogo} alt="" crossOrigin="anonymous" className="size-full object-contain" onError={() => setLogoOk(false)} />
          ) : (
            <span className="text-lg font-bold text-[#2563EB]">{initials(p.businessName)}</span>
          )}
        </div>
        <div className="min-w-0">
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#DBEAFE]">Presented by</p>
          <p className="text-[15px] font-bold leading-snug text-white">{p.businessName}</p>
        </div>
      </div>

      <div className="space-y-4 px-5 pb-5 pt-5">
        <div className="space-y-2">
          <span className="inline-block rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#1D4ED8]">
            {p.typeName} · Admits 1
          </span>
          <h2 className="text-[26px] font-bold leading-[1.05] tracking-tight">{p.eventTitle}</h2>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Field label="Date" value={eventDate(p.startsAt)} />
          <Field label="Time" value={eventTime(p.startsAt)} />
          <div className="col-span-2">
            <Field label="Venue" value={p.venue} />
          </div>
          <Field label="Ticket holder" value={p.holderName} />
          <Field label="Ticket" value={`${p.seq} of ${p.of}${p.price != null ? ` · ${naira(p.price)}` : ''}`} />
          {p.includes && p.includes.length > 0 && (
            <div className="col-span-2">
              <Field label="Includes" value={p.includes.join(' · ')} />
            </div>
          )}
        </div>
      </div>

      <div aria-hidden className="relative mx-4 border-t-2 border-dashed border-[#CBD5E1]">
        <span className="absolute -left-[32px] -top-[15px] size-[28px] rounded-full" style={{ background: backdrop }} />
        <span className="absolute -right-[32px] -top-[15px] size-[28px] rounded-full" style={{ background: backdrop }} />
      </div>

      <div className="flex items-center gap-4 px-5 py-5">
        <div className="shrink-0 rounded-[10px] border border-[#E2E8F0] p-1.5">
          {qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} alt={`QR code for ticket ${p.code}`} className="size-[104px]" />
          ) : (
            <div className="size-[104px] animate-pulse bg-[#F1F5F9]" />
          )}
        </div>
        <div className="min-w-0 space-y-1.5">
          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[#475569]">Ticket code</p>
          <p className="text-[16px] font-bold tracking-[0.03em]">{p.code}</p>
          <p className="text-[11px] leading-snug text-[#475569]">Show this QR code at the entrance. Valid for one entry only.</p>
        </div>
      </div>
      <p className="border-t border-[#F1F5F9] px-5 py-2.5 text-center text-[10px] text-[#64748B]">
        Powered by <strong className="text-[#0F172A]">OgaOS</strong>
        {p.reference && <> · Order {p.reference}</>}
      </p>
    </div>
  )
})

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-0.5">
      <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[#475569]">{label}</p>
      <p className="text-[14px] font-bold leading-snug">{value}</p>
    </div>
  )
}
