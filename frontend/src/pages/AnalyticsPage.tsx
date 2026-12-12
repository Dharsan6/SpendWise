import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, BarChart3, Target, Wallet } from 'lucide-react';
import {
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
import { Empty, PageLoading, Stat } from '../components/Shared';
import { formatMonthLabel, money, MONTH_OPTIONS, YEAR_OPTIONS } from '../lib/format';
import { useData } from '../lib/useData';
import type { Summary } from '../types';

export function AnalyticsPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const { data } = useData<Summary>(`/analytics/income-expense?month=${month}&year=${year}`);
  if (!data) return <PageLoading />;

  const sortedBudgets = [...data.budgets].sort((a, b) => b.spent - a.spent);
  const topBudget = sortedBudgets[0];
  const topCategory = data.categoryBreakdown[0];
  const hasTrends = data.monthlyTrends.some((m) => m.income > 0 || m.expense > 0);
  const hasBreakdown = data.categoryBreakdown.length > 0;

  return (
    <div className="page">
      <div className="page-intro">
        <div>
          <p className="eyebrow">MAKE SENSE OF THE NUMBERS</p>
          <h2>Analytics</h2>
          <p>Useful insight from your real transactions for {formatMonthLabel(month, year)}.</p>
        </div>
        <div className="intro-controls">
          <select
            aria-label="Analytics month"
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
          >
            {MONTH_OPTIONS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Analytics year"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {YEAR_OPTIONS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="stats">
        <Stat title="Monthly income" value={money(data.income)} icon={<ArrowUpRight />} color="green" />
        <Stat title="Monthly expenses" value={money(data.expense)} icon={<ArrowDownRight />} color="red" />
        <Stat
          title="Monthly net savings"
          value={money(data.income - data.expense)}
          icon={<Wallet />}
        />
        <Stat title="Savings rate" value={`${data.savingsRate}%`} icon={<Target />} color="amber" />
      </div>

      <div className="analytics-grid">
        <section className="card chart-card">
          <div className="section-title">
            <div>
              <h3>Monthly trends</h3>
              <p>6-month income vs expenses ending {formatMonthLabel(month, year)}</p>
            </div>
          </div>
          {hasTrends ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={data.monthlyTrends} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eef1f4" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                  />
                  <Tooltip
                    formatter={(value: number) => money(value)}
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #e7ebee',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="income" name="Income" fill="#059669" radius={[5, 5, 0, 0]} maxBarSize={30} isAnimationActive={false} />
                  <Bar dataKey="expense" name="Expenses" fill="#f87171" radius={[5, 5, 0, 0]} maxBarSize={30} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Empty text="No income or expense history in this 6-month window yet." />
          )}
        </section>

        <section className="card chart-card">
          <div className="section-title">
            <div>
              <h3>Expense breakdown</h3>
              <p>By category for {formatMonthLabel(month, year)}</p>
            </div>
          </div>
          {hasBreakdown ? (
            <div className="breakdown-wrap">
              <div className="pie-box">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={data.categoryBreakdown}
                      dataKey="amount"
                      nameKey="categoryName"
                      innerRadius={56}
                      outerRadius={86}
                      paddingAngle={2}
                      isAnimationActive={false}
                    >
                      {data.categoryBreakdown.map((entry) => (
                        <Cell key={entry.categoryId} fill={entry.color || '#059669'} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number) => money(value)}
                      contentStyle={{
                        borderRadius: '10px',
                        border: '1px solid #e7ebee',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="breakdown-list">
                {data.categoryBreakdown.map((item) => (
                  <div className="breakdown-item" key={item.categoryId}>
                    <div className="breakdown-label">
                      <span className="category-dot" style={{ background: item.color }} />
                      <span>{item.categoryName}</span>
                    </div>
                    <div className="breakdown-values tabular-nums">
                      <b>{money(item.amount)}</b>
                      <small>{item.percentage}%</small>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <Empty text="No expenses recorded for this month yet." />
          )}
        </section>
      </div>

      {(topCategory || topBudget) && (
        <section className="insight">
          <BarChart3 size={20} />
          <div>
            <b>
              {topCategory
                ? `Top spending category: ${topCategory.categoryName} (${topCategory.percentage}%)`
                : `Top planned spend: ${topBudget.category.name}`}
            </b>
            <p>
              {topCategory
                ? `You spent ${money(topCategory.amount)} on ${topCategory.categoryName} in ${formatMonthLabel(month, year)}.`
                : `You’ve spent ${money(topBudget.spent)} against a ${money(topBudget.limitAmount)} budget.`}
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
