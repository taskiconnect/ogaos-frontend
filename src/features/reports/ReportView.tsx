'use client'
import type { ReportData } from '@/lib/api/reports'
import { changePct, methodLabel, naira } from '@/lib/api/reports'
import { ArrowDownRight, ArrowUpRight, Lightbulb } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

function Change({ cur, prev, unit, inverse = false }: { cur: number; prev: number; unit: string; inverse?: boolean }) {
  const pct = changePct(cur, prev)
  if (pct === null) return <span className="text-xs text-muted-foreground">Nothing to compare with last {unit}</span>
  const good = inverse ? pct <= 0 : pct >= 0
  const Icon = pct >= 0 ? ArrowUpRight : ArrowDownRight
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium ${good ? 'text-emerald-400' : 'text-red-400'}`}>
      <Icon className="size-3.5" />
      {pct === 0 ? `Same as last ${unit}` : `${Math.abs(pct)}% ${pct > 0 ? 'up' : 'down'} on last ${unit}`}
    </span>
  )
}

function Kpi({ label, value, children, tone }: { label: string; value: string; children?: React.ReactNode; tone?: 'bad' }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 oga-card">
      <p className="text-xs text-muted-foreground sm:text-sm">{label}</p>
      <p className={`mt-2 text-xl font-semibold tracking-tight sm:text-2xl ${tone === 'bad' ? 'text-red-400' : ''}`}>{value}</p>
      <div className="mt-1.5">{children}</div>
    </div>
  )
}

function Table({ head, rows, empty }: { head: string[]; rows: (string | number)[][]; empty: string }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-border text-xs text-muted-foreground">
          {head.map((h, i) => (
            <th key={h} className={`py-2 font-medium ${i > 0 ? 'text-right' : 'text-left'}`}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, ri) => (
          <tr key={ri} className="border-b border-border/60 last:border-0">
            {r.map((c, i) => (
              <td key={i} className={`py-2.5 ${i > 0 ? 'text-right tabular-nums' : ''}`}>
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 oga-card">
      <h2 className="mb-3 font-semibold">{title}</h2>
      {children}
    </section>
  )
}

export function ReportView({ data }: { data: ReportData }) {
  const unit = data.period.type === 'monthly' ? 'month' : 'week'
  const profitKnown = data.profit.cost_coverage_pct >= 80
  const chart = data.days.map((d) => ({
    label:
      data.period.type === 'weekly'
        ? new Date(`${d.date}T12:00:00`).toLocaleDateString('en-NG', { weekday: 'short' })
        : String(new Date(`${d.date}T12:00:00`).getDate()),
    date: d.date,
    total: d.total / 100,
    count: d.count,
  }))

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Kpi label="Sales" value={naira(data.sales.total)}>
          <Change cur={data.sales.total} prev={data.previous_sales.total} unit={unit} />
        </Kpi>
        <Kpi label="Number of sales" value={data.sales.count.toLocaleString('en-NG')}>
          <span className="text-xs text-muted-foreground">Average {naira(data.sales.average)}</span>
        </Kpi>
        <Kpi label="Collected" value={naira(data.sales.collected)}>
          <span className="text-xs text-muted-foreground">Still owed {naira(data.sales.outstanding)}</span>
        </Kpi>
        <Kpi label="Expenses" value={naira(data.expenses.total)}>
          <Change cur={data.expenses.total} prev={data.expenses.previous_total} unit={unit} inverse />
        </Kpi>
        <Kpi
          label="Estimated profit"
          value={profitKnown ? naira(data.profit.net_profit) : '—'}
          tone={profitKnown && data.profit.net_profit < 0 ? 'bad' : undefined}
        >
          <span className="text-xs text-muted-foreground">
            {profitKnown ? 'After cost of goods and expenses' : 'Add cost prices to products to see this'}
          </span>
        </Kpi>
        <Kpi label="Customers who bought" value={data.customers.active.toLocaleString('en-NG')}>
          <span className="text-xs text-muted-foreground">{data.customers.new} new this {unit}</span>
        </Kpi>
      </div>

      {data.highlights.length > 0 && (
        <section className="rounded-2xl border border-blue-500/30 bg-blue-500/10 p-5">
          <h2 className="mb-3 flex items-center gap-2 font-semibold">
            <Lightbulb className="size-4 text-blue-400" /> At a glance
          </h2>
          <ul className="space-y-2 text-sm leading-6">
            {data.highlights.map((h) => (
              <li key={h} className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-blue-400" />
                {h}
              </li>
            ))}
          </ul>
        </section>
      )}

      <Card title="Sales by day">
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1} initialDimension={{ width: 320, height: 200 }}>
            <BarChart data={chart} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.08} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} interval={data.period.type === 'monthly' ? 2 : 0} />
              <YAxis
                tickLine={false}
                axisLine={false}
                fontSize={11}
                width={48}
                tickFormatter={(v: number) => (v >= 1000 ? `₦${Math.round(v / 1000)}k` : `₦${v}`)}
              />
              <Tooltip
                cursor={{ fill: 'rgba(59,130,246,0.08)' }}
                formatter={(v) => [`₦${Number(v).toLocaleString('en-NG')}`, 'Sales']}
                labelFormatter={(_, p) =>
                  p?.[0]
                    ? new Date(`${p[0].payload.date}T12:00:00`).toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long' })
                    : ''
                }
                contentStyle={{ borderRadius: 12, border: '1px solid rgba(148,163,184,.3)', background: '#0b1020', color: '#fff', fontSize: 12 }}
              />
              <Bar dataKey="total" fill="#3b82f6" radius={[6, 6, 0, 0]} maxBarSize={44} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Best-selling products">
          <Table
            head={['Product', 'Qty', 'Sales']}
            rows={data.top_products.map((p) => [p.name, p.quantity, naira(p.total)])}
            empty="No product sales recorded."
          />
        </Card>
        <Card title="How customers paid">
          <Table
            head={['Method', 'Sales', 'Amount']}
            rows={data.payment_methods.map((m) => [methodLabel(m.method), m.count, naira(m.total)])}
            empty="No payments recorded."
          />
        </Card>
        <Card title="Top customers">
          <Table
            head={['Customer', 'Orders', 'Spent']}
            rows={data.top_customers.map((c) => [c.name || 'Customer', c.orders, naira(c.total)])}
            empty="Link sales to customers to see who buys the most."
          />
        </Card>
        <Card title="Where money went">
          <Table
            head={['Expense', 'Amount']}
            rows={data.expenses.categories.map((c) => [c.category, naira(c.total)])}
            empty="No expenses recorded."
          />
        </Card>
        {data.staff.length > 0 && (
          <Card title="Sales by team member">
            <Table head={['Name', 'Sales', 'Amount']} rows={data.staff.map((m) => [m.name, m.count, naira(m.total)])} empty="" />
          </Card>
        )}
        <Card title="Money owed">
          <Table
            head={['', 'Amount']}
            rows={[
              ['Owed to you (debts)', naira(data.debts.owed_to_you)],
              ['Unpaid invoices', naira(data.invoices.outstanding)],
              ['You owe suppliers', naira(data.debts.you_owe)],
              [`Collected on debts this ${unit}`, naira(data.debts.collected)],
              [`Invoice payments this ${unit}`, naira(data.invoices.payments_received)],
            ]}
            empty=""
          />
        </Card>
        <Card title="Stock to reorder">
          <Table
            head={['Product', 'In stock']}
            rows={data.inventory.low_stock.map((p) => [p.name, p.stock])}
            empty="Nothing is running low."
          />
        </Card>
      </div>

      <p className="text-xs text-muted-foreground">
        {data.period.final ? 'Final figures' : 'Figures so far; they are updated when the period closes'} · Africa/Lagos
        time · Profit uses each product’s current cost price, so it is an estimate.
      </p>
    </div>
  )
}
