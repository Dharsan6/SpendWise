import { useMemo, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '../components/Modal';
import { ConfirmModal, Empty, PageLoading } from '../components/Shared';
import api, { apiError } from '../lib/api';
import { useData } from '../lib/useData';
import type { Category, Kind } from '../types';

const PALETTE = ['#059669', '#0284c7', '#7c3aed', '#d97706', '#dc2626', '#db2777', '#475569'];

function CategoryForm({
  existing,
  onDone,
}: {
  existing?: Category;
  onDone: () => void;
}) {
  const [name, setName] = useState(existing?.name || '');
  const [type, setType] = useState<Kind>(existing?.type || 'EXPENSE');
  const [color, setColor] = useState(existing?.color || '#dc2626');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = { name: name.trim(), type, icon: existing?.icon || 'Circle', color };
      if (existing) {
        await api.put(`/categories/${existing.id}`, payload);
        toast.success('Category updated');
      } else {
        await api.post('/categories', payload);
        toast.success('Category created');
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
        Name
        <input
          required
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Subscriptions"
          autoFocus
        />
      </label>
      <label>
        Type
        <select
          name="type"
          value={type}
          onChange={(e) => {
            const next = e.target.value as Kind;
            setType(next);
            if (!existing) {
              setColor(next === 'INCOME' ? '#059669' : '#dc2626');
            }
          }}
        >
          <option value="EXPENSE">Expense</option>
          <option value="INCOME">Income</option>
        </select>
      </label>
      <div>
        <span className="field-label">Color</span>
        <div className="color-swatches" role="radiogroup" aria-label="Category color">
          {PALETTE.map((hex) => (
            <button
              key={hex}
              type="button"
              aria-label={`Color ${hex}`}
              aria-checked={color.toLowerCase() === hex}
              role="radio"
              className={`swatch ${color.toLowerCase() === hex ? 'selected' : ''}`}
              style={{ background: hex }}
              onClick={() => setColor(hex)}
            />
          ))}
        </div>
      </div>
      <button type="submit" disabled={busy} className="button primary submit">
        {busy ? 'Saving…' : existing ? 'Save changes' : 'Create category'}
      </button>
    </form>
  );
}

export function CategoriesPage() {
  const { data: list, loading, refresh } = useData<Category[]>('/categories');
  const [modal, setModal] = useState<Category | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const expenseCats = useMemo(() => (list || []).filter((c) => c.type === 'EXPENSE'), [list]);
  const incomeCats = useMemo(() => (list || []).filter((c) => c.type === 'INCOME'), [list]);

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.delete(`/categories/${deleting.id}`);
      toast.success('Category deleted');
      setDeleting(null);
      refresh();
    } catch (err) {
      toast.error(apiError(err));
      setDeleting(null);
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <div className="page">
      <div className="page-intro">
        <div>
          <p className="eyebrow">YOUR ORGANISATION</p>
          <h2>Categories</h2>
          <p>Keep income and spending neatly organised.</p>
        </div>
        <button type="button" className="button primary" onClick={() => setModal('new')}>
          <Plus size={17} /> <span>New category</span>
        </button>
      </div>

      {loading && !list ? (
        <PageLoading />
      ) : (
        <div className="category-groups">
          <section className="card category-group">
            <div className="section-title">
              <div>
                <h3>Expense categories</h3>
                <p>{expenseCats.length} categories</p>
              </div>
            </div>
            {expenseCats.length ? (
              <div className="category-list">
                {expenseCats.map((c) => (
                  <div className="category-item" key={c.id}>
                    <span className="category-dot" style={{ background: c.color }} />
                    <b>{c.name}</b>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="icon-action"
                        aria-label={`Edit category ${c.name}`}
                        onClick={() => setModal(c)}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-action danger"
                        aria-label={`Delete category ${c.name}`}
                        onClick={() => setDeleting(c)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <Empty text="No expense categories yet." />
            )}
          </section>

          <section className="card category-group">
            <div className="section-title">
              <div>
                <h3>Income categories</h3>
                <p>{incomeCats.length} categories</p>
              </div>
            </div>
            {incomeCats.length ? (
              <div className="category-list">
                {incomeCats.map((c) => (
                  <div className="category-item" key={c.id}>
                    <span className="category-dot" style={{ background: c.color }} />
                    <b>{c.name}</b>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="icon-action"
                        aria-label={`Edit category ${c.name}`}
                        onClick={() => setModal(c)}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-action danger"
                        aria-label={`Delete category ${c.name}`}
                        onClick={() => setDeleting(c)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <Empty text="No income categories yet." />
            )}
          </section>
        </div>
      )}

      {modal && (
        <Modal
          title={modal === 'new' ? 'New category' : 'Edit category'}
          onClose={() => setModal(null)}
        >
          <CategoryForm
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
          title="Delete category"
          message={`Delete "${deleting.name}"? Categories referenced by existing transactions or budgets cannot be deleted.`}
          busy={deleteBusy}
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
