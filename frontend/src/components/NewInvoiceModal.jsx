import { useState } from 'react';
import { formatRupees, todayISO, generateInvoiceNumber } from '../utils/formatters';

const PlusIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

const defaultLine = () => ({ id: Date.now(), description: '', quantity: 1, unitPrice: 0 });

export default function NewInvoiceModal({ onClose, onSubmit, loading }) {
  const [fields, setFields] = useState({
    invoiceNumber: generateInvoiceNumber(),
    customerName: '',
    issueDate: todayISO(),
    dueDate: '',
    status: 'PENDING',
  });

  const [lines, setLines] = useState([defaultLine()]);
  const [errors, setErrors] = useState({});

  const updateField = (key, val) => {
    setFields((p) => ({ ...p, [key]: val }));
    if (errors[key]) setErrors((p) => ({ ...p, [key]: '' }));
  };

  const updateLine = (id, key, val) => {
    setLines((prev) =>
      prev.map((l) => (l.id === id ? { ...l, [key]: key === 'description' ? val : parseFloat(val) || 0 } : l))
    );
  };

  const addLine = () => setLines((p) => [...p, defaultLine()]);

  const removeLine = (id) => {
    if (lines.length === 1) return;
    setLines((p) => p.filter((l) => l.id !== id));
  };

  const invoiceTotal = lines.reduce((s, l) => s + (l.quantity || 0) * (l.unitPrice || 0), 0);

  const validate = () => {
    const e = {};
    if (!fields.invoiceNumber.trim()) e.invoiceNumber = 'Required';
    if (!fields.customerName.trim()) e.customerName = 'Required';
    if (!fields.issueDate) e.issueDate = 'Required';
    if (!fields.dueDate) e.dueDate = 'Required';
    else if (fields.dueDate < fields.issueDate) e.dueDate = 'Due date must be after issue date';

    lines.forEach((l, idx) => {
      if (!l.description.trim()) e[`line_desc_${idx}`] = 'Required';
      if (l.quantity <= 0) e[`line_qty_${idx}`] = 'Must be > 0';
      if (l.unitPrice < 0) e[`line_price_${idx}`] = 'Cannot be negative';
    });

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    onSubmit({
      ...fields,
      lineItems: lines.map(({ description, quantity, unitPrice }) => ({ description, quantity, unitPrice })),
    });
  };

  return (
    <div className="modal-backdrop" onClick={(e) => e.target.className.includes('modal-backdrop') && onClose()}>
      <div className="modal-box modal-lg">
        <div className="modal-head">
          <h2 className="modal-title">Create New Invoice</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
          {/* Invoice details */}
          <div className="form-row" style={{ marginBottom: 14 }}>
            <div className="form-group">
              <label className="form-label">Invoice Number</label>
              <input
                className="form-input"
                value={fields.invoiceNumber}
                onChange={(e) => updateField('invoiceNumber', e.target.value)}
                placeholder="INV-2024-001"
              />
              {errors.invoiceNumber && <div className="form-error">{errors.invoiceNumber}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Customer Name</label>
              <input
                className="form-input"
                value={fields.customerName}
                onChange={(e) => updateField('customerName', e.target.value)}
                placeholder="Customer or company name"
              />
              {errors.customerName && <div className="form-error">{errors.customerName}</div>}
            </div>
          </div>

          <div className="form-row" style={{ marginBottom: 20 }}>
            <div className="form-group">
              <label className="form-label">Issue Date</label>
              <input
                type="date" className="form-input"
                value={fields.issueDate}
                onChange={(e) => updateField('issueDate', e.target.value)}
              />
              {errors.issueDate && <div className="form-error">{errors.issueDate}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input
                type="date" className="form-input"
                value={fields.dueDate}
                onChange={(e) => updateField('dueDate', e.target.value)}
              />
              {errors.dueDate && <div className="form-error">{errors.dueDate}</div>}
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 20 }}>
            <label className="form-label">Status</label>
            <select
              className="form-input"
              value={fields.status}
              onChange={(e) => updateField('status', e.target.value)}
            >
              <option value="PENDING">Pending</option>
              <option value="PAID">Paid</option>
            </select>
          </div>

          {/* Line items */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Line Items
            </span>
            <button className="btn btn-outline btn-sm" onClick={addLine}>
              <PlusIcon /> Add Line
            </button>
          </div>

          <table className="line-table">
            <thead>
              <tr>
                <th>Description</th>
                <th style={{ width: 80 }}>Qty</th>
                <th style={{ width: 130 }}>Unit Price (₹)</th>
                <th style={{ width: 110 }}>Total</th>
                <th style={{ width: 36 }}></th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line, idx) => (
                <tr key={line.id}>
                  <td>
                    <input
                      className="form-input"
                      style={{ padding: '7px 10px' }}
                      value={line.description}
                      onChange={(e) => updateLine(line.id, 'description', e.target.value)}
                      placeholder="Service or item"
                    />
                    {errors[`line_desc_${idx}`] && <div className="form-error">{errors[`line_desc_${idx}`]}</div>}
                  </td>
                  <td>
                    <input
                      type="number" className="form-input"
                      style={{ padding: '7px 10px' }}
                      value={line.quantity}
                      min="0.01" step="0.01"
                      onChange={(e) => updateLine(line.id, 'quantity', e.target.value)}
                    />
                  </td>
                  <td>
                    <input
                      type="number" className="form-input"
                      style={{ padding: '7px 10px' }}
                      value={line.unitPrice}
                      min="0" step="0.01"
                      onChange={(e) => updateLine(line.id, 'unitPrice', e.target.value)}
                    />
                  </td>
                  <td className="line-total-cell">
                    {formatRupees(line.quantity * line.unitPrice)}
                  </td>
                  <td>
                    <button
                      className="remove-row-btn"
                      onClick={() => removeLine(line.id)}
                      disabled={lines.length === 1}
                      title="Remove line"
                    >×</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="modal-total-row">
            <span>Estimated Total:</span>
            <span className="modal-total-amount">{formatRupees(invoiceTotal)}</span>
          </div>
        </div>

        <div className="modal-foot">
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
            {loading ? 'Creating...' : 'Create Invoice'}
          </button>
        </div>
      </div>
    </div>
  );
}
