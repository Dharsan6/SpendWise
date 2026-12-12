import type { ReactNode } from 'react';
import { Wallet } from 'lucide-react';
import { motion } from 'framer-motion';
import { budgetTone, money } from '../lib/format';
import type { Budget } from '../types';
import { Modal } from './Modal';

export function Brand() {
  return (
    <div className="brand">
      <span>
        <Wallet size={20} />
      </span>
      SpendWise
    </div>
  );
}

export function Stat({
  title,
  value,
  icon,
  color = '',
}: {
  title: string;
  value: string;
  icon: ReactNode;
  color?: '' | 'green' | 'red' | 'amber';
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className={`stat ${color}`}
    >
      <span>{icon}</span>
      <p>{title}</p>
      <b className="tabular-nums">{value}</b>
    </motion.div>
  );
}

export function PageLoading() {
  return (
    <div className="page" aria-busy="true" aria-label="Loading content">
      <div className="skeleton hero-skel" />
      <div className="stats">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="skeleton stat-skel" />
        ))}
      </div>
      <div className="skeleton card-skel" />
    </div>
  );
}

export function Empty({ text }: { text: string }) {
  return <div className="empty">{text}</div>;
}

export function BudgetRow({ b }: { b: Budget }) {
  const tone = budgetTone(b.percent);
  return (
    <div className="budget-row">
      <div>
        <span className="category-dot" style={{ background: b.category.color }} />
        <b>{b.category.name}</b>
        <small>
          {money(b.spent)} of {money(b.limitAmount)}
        </small>
      </div>
      <strong className={tone}>{Math.round(b.percent)}%</strong>
      <div className="progress">
        <i className={tone} style={{ width: `${Math.min(100, Math.max(0, b.percent))}%` }} />
      </div>
    </div>
  );
}

export function ConfirmModal({
  title,
  message,
  confirmLabel = 'Delete',
  busy = false,
  onConfirm,
  onCancel,
}: {
  title: string;
  message: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal title={title} onClose={onCancel}>
      <p className="confirm-copy">{message}</p>
      <div className="modal-actions">
        <button type="button" className="button ghost small" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="button" className="button danger small" onClick={onConfirm} disabled={busy}>
          {busy ? 'Deleting…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
