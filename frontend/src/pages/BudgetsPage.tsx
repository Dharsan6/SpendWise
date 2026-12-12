import { useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '../components/Modal';
import { BudgetRow, ConfirmModal, Empty, PageLoading } from '../components/Shared';
import api, { apiError } from '../lib/api';
import {
  budgetStatusLabel,
  budgetTone,
  formatMonthLabel,
  money,
  MONTH_OPTIONS,
  YEAR_OPTIONS,
} from '../lib/format';
import { useData } from '../lib/useData';
import type { Budget, Category } from '../types';

function BudgetForm({
  expenseCategories,
  month,
  year,
  existing,
  onDone,
}: {
  expenseCategories: Category[];
  month: number;
  year: number;
  existing?: Budget;
  onDone: () => void;
}) {
  const [categoryId, setCategoryId] = useState<string>(
    existing ? String(existing.category.id) : String(expenseCategories[0]?.id || ''),
  );
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!categoryId) {
      toast.error('Please create an expense category first.');
      return;
    }
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const body = {
        categoryId: Number(categoryId),
        limitAmount: Number(f.get('limitAmount')),
        month: existing ? existing.month : month,
        year: existing ? existing.year : year,
      };
      if (existing) {
        await api.put(`/budgets/${existing.id}`, body);
        toast.success('Budget updated');
      } else {
        await api.post('/budgets', body);
        toast.success('Budget created');
      }
      onDone();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="form-grid">
      <label>
        Expense category
        <select
          required
          name="categoryId"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
        >
          {expenseCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Monthly limit (₹)
        <input
          required
          name="limitAmount"
          min="1"
          step="0.01"
          type="number"
          defaultValue={existing?.limitAmount}
          placeholder="e.g. 5000"
          autoFocus
        />
      </label>
      <button type="submit" disabled={busy} className="button primary submit">
        {busy ? 'Saving…' : existing ? 'Save changes' : 'Create budget'}
      </button>
    </form>
  );
}

export function BudgetsPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [modal, setModal] = useState<Budget | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Budget | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const { data: list, loading, refresh } = useData<Budget[]>(
    `/budgets?month=${month}&year=${year}`,
  );
  const { data: cats } = useData<Category[]>('/categories');
  const expenseCategories = useMemo(
    () => (cats || []).filter((c) => c.type === 'EXPENSE'),
    [cats],
  );

  const exceededCount = useMemo(
    () => (list || []).filter((b) => b.percent > 100).length,
    [list],
  );
  const nearLimitCount = useMemo(
    () => (list || []).filter((b) => b.percent >= 80 && b.percent <= 100).length,
    [list],
  );

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.delete(`/budgets/${deleting.id}`);
      toast.success('Budget deleted');
      setDeleting(null);
      refresh();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <div className="page">
      <div className="page-intro">
        <div>
          <p className="eyebrow">PLAN WITH PURPOSE</p>
          <h2>Budgets</h2>
          <p>Give every category a clear boundary for {formatMonthLabel(month, year)}.</p>
        </div>
        <div className="intro-controls">
          <select
            aria-label="Select month"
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
            aria-label="Select year"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {YEAR_OPTIONS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <button type="button" className="button primary" onClick={() => setModal('new')}>
            <Plus size={17} /> <span>New budget</span>
          </button>
        </div>
      </div>

      {(exceededCount > 0 || nearLimitCount > 0) && (
        <div
          className={`alert-banner ${exceededCount > 0 ? 'alert-danger' : 'alert-warning'}`}
          role="status"
        >
          <AlertTriangle size={18} />
          <span>
            {exceededCount > 0 &&
              `${exceededCount} ${exceededCount === 1 ? 'budget has' : 'budgets have'} exceeded the monthly limit. `}
            {nearLimitCount > 0 &&
              `${nearLimitCount} ${nearLimitCount === 1 ? 'budget is' : 'budgets are'} nearing the 80%+ threshold.`}
          </span>
        </div>
      )}

      {loading && !list ? (
        <PageLoading />
      ) : (
        <div className="budget-grid">
          {list?.length ? (
            list.map((b) => {
              const tone = budgetTone(b.percent);
              const status = budgetStatusLabel(b.percent);
              return (
                <section className="card budget-card" key={b.id}>
                  <div className="section-title">
                    <div className="budget-title">
                      <span
                        className="category-dot"
                        style={{ background: b.category.color }}
                      />
                      <h3>{b.category.name}</h3>
                      <span className={`status-pill ${tone || 'ok'}`}>{status}</span>
                    </div>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="icon-action"
                        aria-label={`Edit ${b.category.name} budget`}
                        onClick={() => setModal(b)}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-action danger"
                        aria-label={`Delete ${b.category.name} budget`}
                        onClick={() => setDeleting(b)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                  <b className={`budget-amount tabular-nums ${b.remaining < 0 ? 'expense' : ''}`}>
                    {b.remaining < 0
                      ? `${money(Math.abs(b.remaining))} `
                      : `${money(b.remaining)} `}
                    <small>{b.remaining < 0 ? 'over budget' : 'remaining'}</small>
                  </b>
                  <BudgetRow b={b} />
                </section>
              );
            })
          ) : (
            <section className="card wide-empty">
              <Empty
                text={`No budgets for ${formatMonthLabel(
                  month,
                  year,
                )}. Create one for a category you want to keep in check.`}
              />
            </section>
          )}
        </div>
      )}

      {modal && (
        <Modal
          title={modal === 'new' ? 'Create a budget' : 'Edit budget'}
          onClose={() => setModal(null)}
        >
          <BudgetForm
            expenseCategories={expenseCategories}
            month={month}
            year={year}
            existing={modal === 'new' ? undefined : modal}
            onDone={() => {
              setModal(null);
              refresh();
            }}
          />
        </Modal>
      )}

      {deleting && (
        <ConfirmModal
          title="Delete budget"
          message={`Remove the ${formatMonthLabel(deleting.month, deleting.year)} budget for "${
            deleting.category.name
          }"?`}
          busy={deleteBusy}
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
