// PDF layout for a business summary. Rendered in the browser only when the
// user taps "Download PDF", so it adds nothing to normal page loads and needs
// no server work.
import { Document, Font, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import type { ReportData } from '@/lib/api/reports'
import { changePct, methodLabel, naira } from '@/lib/api/reports'

let fontsRegistered = false
function registerFonts() {
  if (fontsRegistered) return
  // Noto Sans (SIL Open Font License), subset to Latin and ₦.
  Font.register({
    family: 'Noto Sans',
    fonts: [
      { src: '/fonts/NotoSans-400Regular.ttf', fontWeight: 400 },
      { src: '/fonts/NotoSans-600SemiBold.ttf', fontWeight: 600 },
      { src: '/fonts/NotoSans-700Bold.ttf', fontWeight: 700 },
    ],
  })
  Font.registerHyphenationCallback((word) => [word])
  fontsRegistered = true
}

const BLUE = '#1d4ed8'
const INK = '#0f172a'
const MUTED = '#64748b'
const LINE = '#e2e8f0'
const SOFT = '#f1f5f9'
const GREEN = '#047857'
const RED = '#b91c1c'

const s = StyleSheet.create({
  page: { fontFamily: 'Noto Sans', fontSize: 9.5, color: INK, paddingTop: 30, paddingBottom: 48, paddingHorizontal: 0 },
  band: { backgroundColor: BLUE, color: 'white', paddingHorizontal: 36, paddingTop: 28, paddingBottom: 22, marginTop: -30 },
  brand: { fontSize: 9, fontWeight: 700, letterSpacing: 1.5, opacity: 0.85 },
  title: { fontSize: 20, fontWeight: 700, marginTop: 8 },
  subtitle: { fontSize: 11, marginTop: 3, opacity: 0.92 },
  body: { paddingHorizontal: 36, paddingTop: 20 },
  kpiRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  kpi: { flex: 1, borderWidth: 1, borderColor: LINE, borderRadius: 6, padding: 10 },
  kpiLabel: { fontSize: 8, color: MUTED },
  kpiValue: { fontSize: 14, fontWeight: 700, marginTop: 4 },
  kpiNote: { fontSize: 7.5, marginTop: 3, color: MUTED },
  h2: { fontSize: 11.5, fontWeight: 700, marginTop: 16, marginBottom: 7 },
  card: { backgroundColor: SOFT, borderRadius: 6, padding: 12 },
  bullet: { flexDirection: 'row', marginBottom: 4 },
  dot: { width: 10, color: BLUE, fontWeight: 700 },
  row: { flexDirection: 'row', paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: LINE },
  th: { fontSize: 8, color: MUTED, fontWeight: 600 },
  right: { textAlign: 'right' },
  twoCol: { flexDirection: 'row', gap: 16 },
  col: { flex: 1 },
  footer: { position: 'absolute', bottom: 20, left: 36, right: 36, fontSize: 7.5, color: MUTED, flexDirection: 'row', justifyContent: 'space-between' },
  chart: { flexDirection: 'row', alignItems: 'flex-end', height: 90, gap: 2, borderBottomWidth: 1, borderBottomColor: LINE },
  barLabel: { fontSize: 6.5, color: MUTED, textAlign: 'center', marginTop: 3 },
})

function Change({ cur, prev, unit, inverse = false }: { cur: number; prev: number; unit: string; inverse?: boolean }) {
  const pct = changePct(cur, prev)
  if (pct === null) return <Text style={s.kpiNote}>No figure for last {unit} to compare</Text>
  const good = inverse ? pct <= 0 : pct >= 0
  return (
    <Text style={[s.kpiNote, { color: good ? GREEN : RED }]}>
      {pct === 0 ? `Same as last ${unit}` : `${pct > 0 ? 'Up' : 'Down'} ${Math.abs(pct)}% on last ${unit}`}
    </Text>
  )
}

function Table({ head, rows, widths }: { head: string[]; rows: (string | number)[][]; widths: number[] }) {
  return (
    <View>
      <View style={s.row}>
        {head.map((h, i) => (
          <Text key={h} style={[s.th, { flex: widths[i] }, i > 0 ? s.right : {}]}>
            {h}
          </Text>
        ))}
      </View>
      {rows.map((r, ri) => (
        <View key={ri} style={s.row} wrap={false}>
          {r.map((cell, i) => (
            <Text key={i} style={[{ flex: widths[i] }, i > 0 ? s.right : {}]}>
              {String(cell)}
            </Text>
          ))}
        </View>
      ))}
    </View>
  )
}

export function ReportPdf({ data }: { data: ReportData }) {
  registerFonts()
  const unit = data.period.type === 'monthly' ? 'month' : 'week'
  const max = Math.max(1, ...data.days.map((d) => d.total))
  const dayLabel = (iso: string) => {
    const d = new Date(`${iso}T12:00:00`)
    return data.period.type === 'weekly'
      ? d.toLocaleDateString('en-NG', { weekday: 'short' })
      : String(d.getDate())
  }
  const profitKnown = data.profit.cost_coverage_pct >= 80

  return (
    <Document title={`${data.business.name} – ${data.period.label}`} author="OgaOS" creator="OgaOS">
      <Page size="A4" style={s.page}>
        <View style={s.band}>
          <Text style={s.brand}>OGAOS · {data.period.type === 'monthly' ? 'MONTHLY' : 'WEEKLY'} BUSINESS SUMMARY</Text>
          <Text style={s.title}>{data.business.name}</Text>
          <Text style={s.subtitle}>{data.period.label}</Text>
        </View>

        <View style={s.body}>
          <View style={s.kpiRow}>
            <View style={s.kpi}>
              <Text style={s.kpiLabel}>Sales</Text>
              <Text style={s.kpiValue}>{naira(data.sales.total)}</Text>
              <Change cur={data.sales.total} prev={data.previous_sales.total} unit={unit} />
            </View>
            <View style={s.kpi}>
              <Text style={s.kpiLabel}>Number of sales</Text>
              <Text style={s.kpiValue}>{data.sales.count.toLocaleString('en-NG')}</Text>
              <Text style={s.kpiNote}>Average {naira(data.sales.average)}</Text>
            </View>
            <View style={s.kpi}>
              <Text style={s.kpiLabel}>Collected</Text>
              <Text style={s.kpiValue}>{naira(data.sales.collected)}</Text>
              <Text style={s.kpiNote}>Still owed {naira(data.sales.outstanding)}</Text>
            </View>
          </View>
          <View style={s.kpiRow}>
            <View style={s.kpi}>
              <Text style={s.kpiLabel}>Expenses</Text>
              <Text style={s.kpiValue}>{naira(data.expenses.total)}</Text>
              <Change cur={data.expenses.total} prev={data.expenses.previous_total} unit={unit} inverse />
            </View>
            <View style={s.kpi}>
              <Text style={s.kpiLabel}>Estimated profit</Text>
              <Text style={[s.kpiValue, { color: data.profit.net_profit < 0 ? RED : INK }]}>
                {profitKnown ? naira(data.profit.net_profit) : '—'}
              </Text>
              <Text style={s.kpiNote}>
                {profitKnown ? 'Sales minus cost of goods and expenses' : 'Add cost prices to your products to see this'}
              </Text>
            </View>
            <View style={s.kpi}>
              <Text style={s.kpiLabel}>Customers</Text>
              <Text style={s.kpiValue}>{data.customers.active.toLocaleString('en-NG')}</Text>
              <Text style={s.kpiNote}>{data.customers.new} new this {unit}</Text>
            </View>
          </View>

          {data.highlights.length > 0 && (
            <>
              <Text style={s.h2}>At a glance</Text>
              <View style={s.card}>
                {data.highlights.map((h) => (
                  <View key={h} style={s.bullet}>
                    <Text style={s.dot}>•</Text>
                    <Text style={{ flex: 1 }}>{h}</Text>
                  </View>
                ))}
              </View>
            </>
          )}

          <View wrap={false}>
          <Text style={s.h2}>Sales by day</Text>
          <View style={s.chart}>
            {data.days.map((d) => (
              <View key={d.date} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                <View
                  style={{
                    width: '70%',
                    height: `${Math.max(d.total > 0 ? 3 : 0, (d.total / max) * 100)}%`,
                    backgroundColor: BLUE,
                    borderTopLeftRadius: 2,
                    borderTopRightRadius: 2,
                  }}
                />
              </View>
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 2 }}>
            {data.days.map((d, i) => (
              <Text key={d.date} style={[s.barLabel, { flex: 1 }]}>
                {data.period.type === 'weekly' || i % 3 === 0 ? dayLabel(d.date) : ''}
              </Text>
            ))}
          </View>
          </View>

          <View style={s.twoCol} wrap={false}>
            <View style={s.col}>
              <Text style={s.h2}>Best-selling products</Text>
              {data.top_products.length ? (
                <Table
                  head={['Product', 'Qty', 'Sales']}
                  widths={[3, 1, 1.6]}
                  rows={data.top_products.map((p) => [p.name, p.quantity, naira(p.total)])}
                />
              ) : (
                <Text style={{ color: MUTED }}>No product sales recorded.</Text>
              )}
            </View>
            <View style={s.col}>
              <Text style={s.h2}>How customers paid</Text>
              {data.payment_methods.length ? (
                <Table
                  head={['Method', 'Sales', 'Amount']}
                  widths={[2.4, 1, 1.6]}
                  rows={data.payment_methods.map((m) => [methodLabel(m.method), m.count, naira(m.total)])}
                />
              ) : (
                <Text style={{ color: MUTED }}>No payments recorded.</Text>
              )}
            </View>
          </View>

          <View style={s.twoCol} wrap={false}>
            <View style={s.col}>
              <Text style={s.h2}>Top customers</Text>
              {data.top_customers.length ? (
                <Table
                  head={['Customer', 'Orders', 'Spent']}
                  widths={[3, 1, 1.6]}
                  rows={data.top_customers.map((c) => [c.name || 'Customer', c.orders, naira(c.total)])}
                />
              ) : (
                <Text style={{ color: MUTED }}>Link sales to customers to see who buys most.</Text>
              )}
            </View>
            <View style={s.col}>
              <Text style={s.h2}>Where money went</Text>
              {data.expenses.categories.length ? (
                <Table
                  head={['Expense', 'Amount']}
                  widths={[3, 1.6]}
                  rows={data.expenses.categories.map((c) => [c.category, naira(c.total)])}
                />
              ) : (
                <Text style={{ color: MUTED }}>No expenses recorded.</Text>
              )}
            </View>
          </View>

          {data.staff.length > 0 && (
            <View wrap={false}>
              <Text style={s.h2}>Sales by team member</Text>
              <Table
                head={['Name', 'Sales', 'Amount']}
                widths={[3, 1, 1.6]}
                rows={data.staff.map((m) => [m.name, m.count, naira(m.total)])}
              />
            </View>
          )}

          <View style={s.twoCol} wrap={false}>
            <View style={s.col}>
              <Text style={s.h2}>Money owed</Text>
              <Table
                head={['', 'Amount']}
                widths={[3, 1.6]}
                rows={[
                  ['Owed to you (debts)', naira(data.debts.owed_to_you)],
                  ['Unpaid invoices', naira(data.invoices.outstanding)],
                  ['You owe suppliers', naira(data.debts.you_owe)],
                  [`Collected on debts this ${unit}`, naira(data.debts.collected)],
                  [`Invoice payments this ${unit}`, naira(data.invoices.payments_received)],
                ]}
              />
            </View>
            <View style={s.col}>
              <Text style={s.h2}>Stock to reorder</Text>
              {data.inventory.low_stock.length ? (
                <Table
                  head={['Product', 'In stock']}
                  widths={[3, 1.2]}
                  rows={data.inventory.low_stock.map((p) => [p.name, p.stock])}
                />
              ) : (
                <Text style={{ color: MUTED }}>Nothing is running low.</Text>
              )}
            </View>
          </View>
        </View>

        <View style={s.footer} fixed>
          <Text>
            {data.period.final ? 'Final figures' : 'Figures so far'} · Africa/Lagos time · Generated by OgaOS
          </Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  )
}

/** Builds the PDF and starts the download. */
export async function downloadReportPdf(data: ReportData) {
  const { pdf } = await import('@react-pdf/renderer')
  const blob = await pdf(<ReportPdf data={data} />).toBlob()
  const url = URL.createObjectURL(blob)
  const safe = (x: string) => x.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-')
  const a = document.createElement('a')
  a.href = url
  a.download = `${safe(data.business.name) || 'OgaOS'}-${data.period.type}-summary-${data.period.start}.pdf`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
