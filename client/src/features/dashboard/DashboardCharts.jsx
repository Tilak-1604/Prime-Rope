import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AmountDisplay, EmptyState, LoadingSkeleton } from '@/components/common';
import { formatINR, roundRupee } from '@/utils/format';

const EXPENSE_COLORS = [
  '#1e3a8a',
  '#0f766e',
  '#b45309',
  '#475569',
  '#be123c',
  '#4338ca',
  '#0369a1',
];

function CurrencyTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      {label && <p className="mb-1 font-semibold text-slate-900">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry) => (
          <div
            key={entry.name}
            className="flex items-center justify-between gap-4"
          >
            <span className="flex items-center gap-1.5 text-slate-600">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-medium text-slate-900 tabular-nums">
              {formatINR(entry.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function compactAxisINR(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return '₹0';
  if (Math.abs(num) >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
  if (Math.abs(num) >= 1000) return `₹${(num / 1000).toFixed(0)}k`;
  return `₹${roundRupee(num)}`;
}

export function DashboardCharts({
  trends = [],
  trendsLoading = false,
  expenseBreakdown = { totalAmount: 0, items: [] },
  expenseLoading = false,
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* 1. Purchase vs Sales & Monthly Trends */}
      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Purchase vs Sales & Monthly Trends
          </CardTitle>
        </CardHeader>
        <CardContent>
          {trendsLoading ? (
            <LoadingSkeleton rows={4} columns={3} />
          ) : !trends.length ? (
            <EmptyState
              title="No trend data for this period"
              description="Purchases, sales, and expenses will appear here once recorded."
              className="py-10"
            />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={trends}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: '#475569' }}
                  />
                  <YAxis
                    tickFormatter={compactAxisINR}
                    tick={{ fontSize: 12, fill: '#475569' }}
                    width={64}
                  />
                  <Tooltip content={<CurrencyTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="sales"
                    name="Sales"
                    fill="#047857"
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar
                    dataKey="purchases"
                    name="Purchase"
                    fill="#1e3a8a"
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar
                    dataKey="expenses"
                    name="Expense"
                    fill="#b45309"
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar
                    dataKey="labourCost"
                    name="Labour Cost"
                    fill="#64748b"
                    radius={[3, 3, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 2. Estimated Business Surplus Trend */}
      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Estimated Business Surplus Trend
          </CardTitle>
        </CardHeader>
        <CardContent>
          {trendsLoading ? (
            <LoadingSkeleton rows={4} columns={3} />
          ) : !trends.length ? (
            <EmptyState
              title="No surplus trend for this period"
              description="Monthly estimated surplus will display here when transactions exist."
              className="py-10"
            />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={trends}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: '#475569' }}
                  />
                  <YAxis
                    tickFormatter={compactAxisINR}
                    tick={{ fontSize: 12, fill: '#475569' }}
                    width={64}
                  />
                  <Tooltip content={<CurrencyTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="estimatedSurplus"
                    name="Estimated Surplus"
                    stroke="#0f766e"
                    fill="#ccfbf1"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3. Expense Distribution */}
      <Card className="shadow-sm lg:col-span-2">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Expense Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          {expenseLoading ? (
            <LoadingSkeleton rows={4} columns={3} />
          ) : !expenseBreakdown.items?.length ? (
            <EmptyState
              title="No expenses in this period"
              description="Expense distribution will appear here when expenses are recorded."
              className="py-10"
            />
          ) : (
            <div className="grid gap-6 md:grid-cols-2 items-center">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expenseBreakdown.items}
                      dataKey="totalAmount"
                      nameKey="expenseName"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={88}
                      paddingAngle={2}
                    >
                      {expenseBreakdown.items.map((entry, idx) => (
                        <Cell
                          key={entry.expenseName}
                          fill={EXPENSE_COLORS[idx % EXPENSE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<CurrencyTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {expenseBreakdown.items.map((item, idx) => (
                  <div
                    key={item.expenseName}
                    className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2 last:border-b-0 last:pb-0 text-sm"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            EXPENSE_COLORS[idx % EXPENSE_COLORS.length],
                        }}
                      />
                      <span className="truncate font-medium text-slate-800">
                        {item.expenseName}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        ({item.count})
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {item.percentage}%
                      </span>
                      <AmountDisplay
                        value={item.totalAmount}
                        className="font-semibold"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
