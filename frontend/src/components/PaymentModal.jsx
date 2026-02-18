import { useState } from 'react';
import { formatRupees, todayISO } from '../utils/formatters';

export default function PaymentModal({ invoice, onClose, onSubmit, loading }) {
  const [form, setForm] = useState({ amount: '', paymentDate: todayISO(), note: '' });
  const [errors, setErrors] = useState({});

  const update = (key, val) => {
    setForm((p) => ({ ...p, [key]: val }));
    if (errors[key]) setErrors((p) => ({ ...p, [key]: '' }));
  };

  const validate = () => {
    const e = {};
    const amt = parseFloat(form.amount);
    if (!form.amount || isNaN(amt) || amt <= 0) {
      e.amount = 'Enter a valid amount greater than ₹0';
    } else if (amt > invoice.balanceDue) {
      e.amount = `Cannot exceed balance due of ${formatRupees(invoice.balanceDue)}`;
    }
    if (!form.paymentDate) e.paymentDate = 'Payment date is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    onSubmit({ amount: parseFloat(form.amount), paymentDate: form.paymentDate, note: form.note });
  };

  return (
    <div className="modal-backdrop" onClick={(e) => e.target.className.includes('modal-backdrop') && onClose()}>
      <div className="modal-box">
        <div className="modal-head">
          <h2 className="modal-title">Record Payment</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          <div className="balance-hint">
            Balance due: <strong>{formatRupees(invoice.balanceDue)}</strong> — maximum payment allowed
          </div>

          <div className="form-group">
            <label className="form-label">Payment Amount (₹)</label>
            <input
              type="number"
              className="form-input"
              placeholder="0.00"
              min="1"
              step="0.01"
              max={invoice.balanceDue}
              value={form.amount}
              onChange={(e) => update('amount', e.target.value)}
            />
            {errors.amount && <div className="form-error">{errors.amount}</div>}
          </div>

          <div className="form-group">
            <label className="form-label">Payment Date</label>
            <input
              type="date"
              className="form-input"
              value={form.paymentDate}
              onChange={(e) => update('paymentDate', e.target.value)}
            />
            {errors.paymentDate && <div className="form-error">{errors.paymentDate}</div>}
          </div>

          <div className="form-group">
            <label className="form-label">
              Note{' '}
              <span style={{ color: 'var(--text-3)', fontWeight: 400 }}>(optional)</span>
            </label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. NEFT transfer, UPI, Cheque..."
              value={form.note}
              onChange={(e) => update('note', e.target.value)}
            />
          </div>
        </div>

        <div className="modal-foot">
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
            {loading ? 'Recording...' : 'Record Payment'}
          </button>
        </div>
      </div>
    </div>
  );
}
