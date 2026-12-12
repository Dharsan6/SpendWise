import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '../components/Modal';
import { ConfirmModal, Empty, PageLoading } from '../components/Shared';
import api, { apiError } from '../lib/api';
import { formatDateShort, money } from '../lib/format';
import { useData } from '../lib/useData';
import type { Category, Kind, Transaction } from '../types';

const PAGE_SIZE = 10;

function TransactionForm({
  categories,
  existing,
  onDone,
}: {
  categories: Category[];
  existing?: Transaction;
  onDone: () => void;
}) {
  const [type, setType] = useState<Kind>(existing?.type || 'EXPENSE');
  const typeCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type],
  );
  const [categoryId, setCategoryId] = useState<string>(() => {
    if (existing) return String(existing.category.id);
    const first = categories.find((c) => c.type === 'EXPENSE');
    return first ? String(first.id) : '';
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const stillValid = typeCategories.some((c) => String(c.id) === categoryId);
    if (!stillValid) {
      setCategoryId(typeCategories[0] ? String(typeCategories[0].id) : '');
    }
  }, [typeCategories, categoryId]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!categoryId) {
      toast.error(`Create a ${type.toLowerCase()} category first.`);
      return;
    }
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const body = {
        amount: Number(f.get('amount')),
        type,
        categoryId: Number(categoryId),
        description: String(f.get('description') || '').trim(),
        transactionDate: String(f.get('transactionDate')),
      };
      if (existing) {
        await api.put(`/transactions/${existing.id}`, body);
        toast.success('Transaction updated');
      } else {
        await api.post('/transactions', body);
        toast.success('Transaction added');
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
      <div className="type-toggle" role="group" aria-label="Transaction type">
        <button
          type="button"
          className={type === 'EXPENSE' ? 'active expense' : ''}
          onClick={() => setType('EXPENSE')}
        >
          Expense
        </button>
        <button
          type="button"
          className={type === 'INCOME' ? 'active incomebg' : ''}
          onClick={() => setType('INCOME')}
        >
          Income
        </button>
      </div>
      <label>
        Amount (₹)
        <input
          required
          name="amount"
          type="number"
          min="0.01"
          step="0.01"
          defaultValue={existing?.amount}
          placeholder="0.00"
          autoFocus
        />
      </label>
      <label>
        Category
        <select
          required
          name="categoryId"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
        >
          {typeCategories.map((c) => (
            <option value={c.id} key={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Description (optional)
        <input
          name="description"
          maxLength={300}
          defaultValue={existing?.description ?? ''}
          placeholder="What was this for?"
        />
      </label>
      <label>
        Date
        <input
          required
          name="transactionDate"
          type="date"
          defaultValue={existing?.transactionDate || new Date().toISOString().slice(0, 10)}
        />
      </label>
      <button type="submit" disabled={busy} className="button primary submit">
        {busy ? 'Saving…' : existing ? 'Save changes' : 'Add transaction'}
      </button>
    </form>
  );
}

export function TransactionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sort, setSort] = useState('date_desc');
  const [page, setPage] = useState(1);

  const [modal, setModal] = useState<Transaction | 'new' | null>(
    searchParams.get('new') ? 'new' : null,
  );
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [exporting, setExporting] = useState(false);

  const { data: categories } = useData<Category[]>('/categories');

  const queryPath = useMemo(() => {
    const params = new URLSearchParams();
    if (typeFilter) params.set('type', typeFilter);
    if (categoryFilter) params.set('categoryId', categoryFilter);
    if (fromDate) params.set('from', fromDate);
    if (toDate) params.set('to', toDate);
    if (q.trim()) params.set('q', q.trim());
    if (sort) params.set('sort', sort);
    const qs = params.toString();
    return qs ? `/transactions?${qs}` : '/transactions';
  }, [typeFilter, categoryFilter, fromDate, toDate, q, sort]);

  const { data: list, loading, refresh } = useData<Transaction[]>(queryPath);

  useEffect(() => {
    if (searchParams.get('new')) {
      setModal('new');
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    setPage(1);
  }, [typeFilter, categoryFilter, fromDate, toDate, q, sort]);

  const totalItems = list?.length || 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(
    () => (list || []).slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [list, safePage],
  );

  const hasActiveFilters = Boolean(q || typeFilter || categoryFilter || fromDate || toDate || sort !== 'date_desc');

  function clearFilters() {
    setQ('');
    setTypeFilter('');
    setCategoryFilter('');
    setFromDate('');
    setToDate('');
    setSort('date_desc');
  }

  async function handleExport() {
    setExporting(true);
    try {
      const exportPath = queryPath.replace('/transactions', '/transactions/export');
      const res = await api.get(exportPath, { responseType: 'blob' });
      const blobUrl = URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8;' }));
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = 'spendwise-transactions.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
      toast.success('CSV exported');
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setExporting(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.delete(`/transactions/${deleting.id}`);
      toast.success('Transaction deleted');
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
          <p className="eyebrow">ACTIVITY</p>
          <h2>Transactions</h2>
          <p>Every rupee, accounted for.</p>
        </div>
        <button type="button" className="button primary" onClick={() => setModal('new')}>
          <Plus size={17} /> <span>Add transaction</span>
        </button>
      </div>

      <section className="card">
        <search className="filter-bar">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search description or category…"
            aria-label="Search transactions"
          />
          <select
            aria-label="Filter by type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="">All types</option>
            <option value="EXPENSE">Expenses</option>
            <option value="INCOME">Income</option>
          </select>
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All categories</option>
            {categories?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.type === 'INCOME' ? 'Income' : 'Expense'})
              </option>
            ))}
          </select>
          <input
            type="date"
            aria-label="From date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            title="From date"
          />
          <input
            type="date"
            aria-label="To date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            title="To date"
          />
          <select
            aria-label="Sort transactions"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="date_desc">Newest first</option>
            <option value="date_asc">Oldest first</option>
            <option value="amount_desc">Highest amount</option>
            <option value="amount_asc">Lowest amount</option>
          </select>
          <div className="filter-actions">
            {hasActiveFilters && (
              <button type="button" className="button ghost small" onClick={clearFilters}>
                Reset
              </button>
            )}
            <button
              type="button"
              className="button ghost small"
              onClick={handleExport}
              disabled={exporting}
            >
              <Download size={14} /> {exporting ? 'Exporting…' : 'Export CSV'}
            </button>
          </div>
        </search>

        {loading && !list ? (
          <PageLoading />
        ) : paged.length ? (
          <>
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Transactions table">
              <table className="tx-table">
                <thead>
                  <tr>
                    <th scope="col">Details</th>
                    <th scope="col">Category</th>
                    <th scope="col">Date</th>
                    <th scope="col">Type</th>
                    <th scope="col" className="align-right">
                      Amount
                    </th>
                    <th scope="col" className="align-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((t) => (
                    <tr key={t.id}>
                      <td data-label="Details">
                        <div className="tx-detail">
                          <span
                            className="category-dot"
                            style={{ background: t.category.color }}
                          />
                          <b>{t.description || t.category.name}</b>
                        </div>
                      </td>
                      <td data-label="Category">{t.category.name}</td>
                      <td data-label="Date" className="muted-cell">
                        {formatDateShort(t.transactionDate)}
                      </td>
                      <td data-label="Type">
                        <span className={`badge ${t.type === 'INCOME' ? 'badge-green' : 'badge-red'}`}>
                          {t.type === 'INCOME' ? 'Income' : 'Expense'}
                        </span>
                      </td>
                      <td
                        data-label="Amount"
                        className={`align-right tabular-nums ${
                          t.type === 'INCOME' ? 'income' : 'expense'
                        }`}
                      >
                        <strong>
                          {t.type === 'INCOME' ? '+' : '−'} {money(t.amount)}
                        </strong>
                      </td>
                      <td data-label="Actions" className="align-right">
                        <div className="row-actions">
                          <button
                            type="button"
                            className="icon-action"
                            aria-label={`Edit transaction ${t.description || t.category.name}`}
                            onClick={() => setModal(t)}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-action danger"
                            aria-label={`Delete transaction ${t.description || t.category.name}`}
                            onClick={() => setDeleting(t)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <span className="pagination-meta">
                Showing {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, totalItems)} of {totalItems}
              </span>
              <div className="pagination-controls">
                <button
                  type="button"
                  className="button ghost small"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <span className="pagination-page">
                  Page {safePage} of {totalPages}
                </span>
                <button
                  type="button"
                  className="button ghost small"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        ) : (
          <Empty
            text={
              hasActiveFilters
                ? 'No transactions match your filters.'
                : 'No transactions yet. Add your first one to get started.'
            }
          />
        )}
      </section>

      {modal && categories && (
        <Modal
          title={modal === 'new' ? 'Add transaction' : 'Edit transaction'}
          onClose={() => setModal(null)}
        >
          <TransactionForm
            categories={categories}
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
          title="Delete transaction"
          message={`Are you sure you want to delete "${
            deleting.description || deleting.category.name
          }" (${money(deleting.amount)})?`}
          busy={deleteBusy}
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
