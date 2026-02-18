import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { invoiceService } from '../services/invoiceService';
import { formatRupees, formatDate } from '../utils/formatters';
import { useToast } from '../context/ToastContext';
import PaymentModal from '../components/PaymentModal';

const BackIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="15 18 9 12 15 6" />
  </svg>
);

const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

function BannerStatus({ status, isArchived }) {
  const cls = isArchived ? 'archived' : status.toLowerCase();
  const label = isArchived ? 'Archived' : status;
  return <span className={`banner-status ${cls}`}>{label}</span>;
}

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showPayModal, setShowPayModal] = useState(false);
  const [payLoading, setPayLoading] = useState(false);
  const [archiving, setArchiving] = useState(false);

  const loadInvoice = useCallback(async () => {
    setLoading(true);
    try {
      const res = await invoiceService.getById(id);
      setInvoice(res.data);
    } catch (err) {
      toast.error('Failed to load invoice: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { loadInvoice(); }, [loadInvoice]);

  const handlePayment = async (formData) => {
    setPayLoading(true);
    try {
      const res = await invoiceService.addPayment(id, formData);
      setInvoice(res.data);
      setShowPayModal(false);
      toast.success('Payment recorded successfully!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPayLoading(false);
    }
  };

  const handleArchiveToggle = async () => {
    const action = invoice.isArchived ? 'restore' : 'archive';
    const confirm = window.confirm(`${action === 'archive' ? 'Archive' : 'Restore'} this invoice?`);
    if (!confirm) return;
    setArchiving(true);
    try {
      const res = action === 'archive'
        ? await invoiceService.archive(id)
        : await invoiceService.restore(id);
      setInvoice((prev) => ({ ...prev, isArchived: res.data.isArchived }));
      toast.success(`Invoice ${action}d successfully.`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setArchiving(false);
    }
  };

  if (loading) {
    return <div className="center-state"><div className="spinner" /><p>Loading invoice...</p></div>;
  }

  if (!invoice) {
    return (
      <div className="center-state">
        <p>Invoice not found.</p>
        <button className="btn btn-outline" onClick={() => navigate('/')}>← Back</button>
      </div>
    );
  }

  const total = parseFloat(invoice.total) || 0;
  const paid = parseFloat(invoice.amountPaid) || 0;
  const balance = parseFloat(invoice.balanceDue) || 0;
  const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
  const canPay = invoice.status !== 'PAID' && !invoice.isArchived;

  return (
    <>
      {/* Top bar */}
      <div className="detail-topbar">
        <button className="back-btn" onClick={() => navigate('/')}>
          <BackIcon /> Back to Invoices
        </button>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            className="btn btn-outline btn-sm"
            onClick={handleArchiveToggle}
            disabled={archiving}
          >
            {invoice.isArchived ? 'Restore' : 'Archive'}
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => setShowPayModal(true)}
            disabled={!canPay}
            title={!canPay ? (invoice.status === 'PAID' ? 'Already paid' : 'Invoice is archived') : ''}
            style={!canPay ? { opacity: 0.5, cursor: 'not-allowed' } : {}}
          >
            + Add Payment
          </button>
        </div>
      </div>

      {/* Invoice banner */}
      <div className="invoice-banner">
        <div className="banner-glow" />
        <div>
          <div className="banner-label">Invoice</div>
          <div className="banner-number">#{invoice.invoiceNumber}</div>
          <div className="banner-customer">{invoice.customerName}</div>
          <div className="banner-dates">
            Issued {formatDate(invoice.issueDate)} &nbsp;·&nbsp; Due {formatDate(invoice.dueDate)}
          </div>
        </div>
        <div className="banner-right">
          <BannerStatus status={invoice.status} isArchived={invoice.isArchived} />
          <div>
            <div className="banner-amount-label">Total Amount</div>
            <div className="banner-amount">{formatRupees(total)}</div>
          </div>
        </div>
      </div>

      {/* 2-col layout */}
      <div className="detail-grid">
        {/* LEFT — Line items + Payments */}
        <div>
          {/* Line items */}
          <div className="card">
            <div style={{ padding: '16px 20px 12px', borderBottom: '1px solid var(--border)' }}>
              <span className="card-title" style={{ padding: 0 }}>Line Items</span>
            </div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th className="text-right">Qty</th>
                  <th className="text-right">Unit Price</th>
                  <th className="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {(invoice.lineItems || []).map((item) => (
                  <tr key={item._id}>
                    <td style={{ fontWeight: 500 }}>{item.description}</td>
                    <td className="text-right mono">{parseFloat(item.quantity)}</td>
                    <td className="text-right mono">{formatRupees(item.unitPrice)}</td>
                    <td className="text-right mono" style={{ fontWeight: 600 }}>{formatRupees(item.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Payments */}
          <div className="card">
            <div className="card-head">
              <span className="card-title" style={{ padding: 0 }}>Payment History</span>
              {canPay && (
                <button className="btn btn-primary btn-sm" onClick={() => setShowPayModal(true)}>
                  + Record Payment
                </button>
              )}
            </div>

            {(invoice.payments || []).length === 0 ? (
              <div className="center-state" style={{ padding: '32px 20px' }}>
                <p>No payments recorded yet.</p>
              </div>
            ) : (
              (invoice.payments || []).map((p) => (
                <div key={p._id} className="payment-row">
                  <div>
                    <div className="pay-amount">{formatRupees(p.amount)}</div>
                    <div className="pay-date">{formatDate(p.paymentDate)}</div>
                    {p.note && <div className="pay-note">{p.note}</div>}
                  </div>
                  <div style={{ color: 'var(--green)', display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, fontWeight: 500 }}>
                    <CheckIcon /> Recorded
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* RIGHT — Summary + Meta */}
        <div>
          {/* Totals card */}
          <div className="totals-card">
            <div className="totals-title">Payment Summary</div>

            <div className="totals-row">
              <span className="totals-label">Subtotal</span>
              <span className="totals-val">{formatRupees(total)}</span>
            </div>

            <hr className="totals-sep" />

            <div className="totals-row">
              <span className="totals-label">Invoice Total</span>
              <span className="totals-val bold">{formatRupees(total)}</span>
            </div>
            <div className="totals-row">
              <span className="totals-label">Amount Paid</span>
              <span className="totals-val green">{formatRupees(paid)}</span>
            </div>

            <hr className="totals-sep" />

            <div className="totals-row" style={{ marginBottom: 0 }}>
              <span className="totals-label" style={{ fontWeight: 600 }}>Balance Due</span>
              <span className={`totals-val lg ${balance > 0 ? 'accent' : 'green'}`}>{formatRupees(balance)}</span>
            </div>

            {/* Progress */}
            <div className="progress-wrap">
              <div className="progress-track">
                <div
                  className={`progress-fill ${pct >= 100 ? 'full' : ''}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="progress-label">{pct}% paid</div>
            </div>

            <button
              className="btn btn-primary btn-full"
              onClick={() => setShowPayModal(true)}
              disabled={!canPay}
              style={!canPay ? { opacity: 0.5, cursor: 'not-allowed' } : {}}
            >
              {invoice.status === 'PAID' ? '✓ Fully Paid' : 'Record Payment'}
            </button>
          </div>

          {/* Meta */}
          <div className="meta-card">
            <div className="meta-row">
              <span className="meta-label">Status</span>
              <span>
                {invoice.isArchived
                  ? <span className="badge badge-archived">Archived</span>
                  : invoice.status === 'PAID'
                  ? <span className="badge badge-paid">Paid</span>
                  : <span className="badge badge-draft">Draft</span>
                }
              </span>
            </div>
            <div className="meta-row">
              <span className="meta-label">Issue Date</span>
              <span className="meta-val">{formatDate(invoice.issueDate)}</span>
            </div>
            <div className="meta-row">
              <span className="meta-label">Due Date</span>
              <span className="meta-val">{formatDate(invoice.dueDate)}</span>
            </div>
            <div className="meta-row">
              <span className="meta-label">Archived</span>
              <span className="meta-val">{invoice.isArchived ? 'Yes' : 'No'}</span>
            </div>
            <div className="meta-row">
              <span className="meta-label">Line Items</span>
              <span className="meta-val">{(invoice.lineItems || []).length}</span>
            </div>
            <div className="meta-row">
              <span className="meta-label">Payments</span>
              <span className="meta-val">{(invoice.payments || []).length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      {showPayModal && (
        <PaymentModal
          invoice={invoice}
          onClose={() => setShowPayModal(false)}
          onSubmit={handlePayment}
          loading={payLoading}
        />
      )}
    </>
  );
}
