import { NavLink } from 'react-router-dom';
import {
  ArrowDownRight,
  ArrowUpRight,
  ReceiptIndianRupee,
  Target,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BudgetRow, Empty, PageLoading, Stat } from '../components/Shared';
import { currentMonthLabel, formatDateShort, money } from '../lib/format';
import { useData } from '../lib/useData';
import type { Summary } from '../types';

export function OverviewPage() {
  const { data } = useData<Summary>('/dashboard/summary');
  if (!data) return <PageLoading />;

  const hasTrendData = data.monthlyTrends.some((m) => m.income > 0 || m.expense > 0);

  return (
    <div className="page">
      <div className="welcome">
        <div>
          <p className="eyebrow">YOUR MONEY, AT A GLANCE</p>
          <h2>Good to see you.</h2>
          <p>Here’s how your {currentMonthLabel} is shaping up.</p>
        </div>
      </div>

      <div className="stats">
        <Stat title="Total balance" value={money(data.balance)} icon={<Wallet />} />
        <Stat
          title="Income this month"
          value={money(data.income)}
          icon={<ArrowUpRight />}
          color="green"
        />
        <Stat
          title="Expenses this month"
          value={money(data.expense)}
          icon={<ArrowDownRight />}
          color="red"
        />
        <Stat
          title="Savings rate"
          value={`${data.savingsRate}%`}
          icon={<Target />}
          color="amber"
        />
      </div>

      <div className="grid">
        <section className="card chart-card">
          <div className="section-title">
            <div>
              <h3>Monthly cash flow</h3>
              <p>Last 6 months income vs expenses</p>
            </div>
            <span className="pill">{currentMonthLabel}</span>
          </div>
          {hasTrendData ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.monthlyTrends} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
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
                  <Bar dataKey="income" name="Income" fill="#059669" radius={[5, 5, 0, 0]} maxBarSize={28} isAnimationActive={false} />
                  <Bar dataKey="expense" name="Expenses" fill="#f87171" radius={[5, 5, 0, 0]} maxBarSize={28} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Empty text="Add income or expense transactions to see your 6-month trend." />
          )}
        </section>

        <section className="card">
          <div className="section-title">
            <div>
              <h3>Budget pulse</h3>
              <p>Category spending this month</p>
            </div>
            <NavLink to="/budgets">Manage</NavLink>
          </div>
          {data.budgets.length ? (
            data.budgets.slice(0, 4).map((b) => <BudgetRow key={b.id} b={b} />)
          ) : (
            <Empty text="Create a budget to see your progress." />
          )}
        </section>
      </div>

      <section className="card">
        <div className="section-title">
          <div>
            <h3>Recent transactions</h3>
            <p>Your latest activity</p>
          </div>
          <NavLink to="/transactions">View all</NavLink>
        </div>
        {data.recentTransactions.length ? (
          <div className="transactions">
            {data.recentTransactions.map((t) => (
              <div className="transaction" key={t.id}>
                <span
                  className="transaction-icon"
                  style={{ background: `${t.category.color}18`, color: t.category.color }}
                >
                  <ReceiptIndianRupee size={18} />
                </span>
                <div>
                  <b>{t.description || t.category.name}</b>
                  <small>
                    {t.category.name} · {formatDateShort(t.transactionDate)}
                  </small>
                </div>
                <strong className={`tabular-nums ${t.type === 'INCOME' ? 'income' : 'expense'}`}>
                  {t.type === 'INCOME' ? '+' : '−'} {money(t.amount)}
                </strong>
              </div>
            ))}
          </div>
        ) : (
          <Empty text="No transactions yet. Add your first one to get started." />
        )}
      </section>
    </div>
  );
}
