import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { invoiceService } from '../services/invoiceService';
import { formatRupees, formatDate } from '../utils/formatters';
import { useToast } from '../context/ToastContext';
import NewInvoiceModal from '../components/NewInvoiceModal';

const PlusIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

const SearchIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

function StatusBadge({ status, isArchived }) {
  if (isArchived) return <span className="badge badge-archived">Archived</span>;
  if (status === 'PAID') return <span className="badge badge-paid">Paid</span>;
  return <span className="badge badge-draft">Draft</span>;
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const isArchivedView = location.search.includes('archived=true');

  const [invoices, setInvoices] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showNewModal, setShowNewModal] = useState(false);
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [invRes, statsRes] = await Promise.all([
        invoiceService.getAll(isArchivedView),
        !isArchivedView ? invoiceService.getStats() : Promise.resolve(null),
      ]);
      setInvoices(invRes.data || []);
      if (statsRes) setStats(statsRes.data);
    } catch (err) {
      toast.error('Failed to load invoices: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [isArchivedView]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = invoices.filter((inv) => {
    const q = search.toLowerCase();
    const matchesSearch =
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.customerName.toLowerCase().includes(q);
    const matchesStatus =
      statusFilter === 'all' || inv.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCreate = async (formData) => {
    setCreating(true);
    try {
      await invoiceService.create(formData);
      toast.success('Invoice created successfully!');
      setShowNewModal(false);
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">{isArchivedView ? 'Archived Invoices' : 'Invoices'}</h1>
          <p className="page-sub">
            {isArchivedView
              ? 'Invoices that have been archived'
              : 'Manage and track all your invoices'}
          </p>
        </div>
        {!isArchivedView && (
          <button className="btn btn-primary" onClick={() => setShowNewModal(true)}>
            <PlusIcon /> New Invoice
          </button>
        )}
      </div>

      {/* Stats */}
      {!isArchivedView && stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Invoices</div>
            <div className="stat-value">{stats.total}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Outstanding</div>
            <div className="stat-value accent">{stats.draft}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Paid</div>
            <div className="stat-value green">{stats.paid}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Balance Due</div>
            <div className="stat-value orange">{formatRupees(stats.totalBalance)}</div>
          </div>
        </div>
      )}

      {/* Invoice list card */}
      <div className="card">
        <div className="card-head">
          <div className="search-wrap">
            <SearchIcon />
            <input
              className="search-input"
              placeholder="Search by customer or invoice #..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="filter-tabs">
            {['all', 'DRAFT', 'PAID'].map((s) => (
              <button
                key={s}
                className={`filter-tab ${statusFilter === s ? 'active' : ''}`}
                onClick={() => setStatusFilter(s)}
              >
                {s === 'all' ? 'All' : s.charAt(0) + s.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="center-state"><div className="spinner" /><p>Loading invoices...</p></div>
        ) : filtered.length === 0 ? (
          <div className="center-state">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.25">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
            <p>No invoices found.</p>
            {!isArchivedView && (
              <button className="btn btn-primary btn-sm" onClick={() => setShowNewModal(true)}>
                Create your first invoice
              </button>
            )}
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Customer</th>
                <th>Issue Date</th>
                <th>Due Date</th>
                <th className="text-right">Total</th>
                <th className="text-right">Balance Due</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((inv) => (
                <tr key={inv._id}>
                  <td>
                    <span className="inv-link" style={{ cursor: 'pointer' }} onClick={() => navigate(`/invoices/${inv._id}`)}>
                      #{inv.invoiceNumber}
                    </span>
                  </td>
                  <td style={{ fontWeight: 500 }}>{inv.customerName}</td>
                  <td style={{ color: 'var(--text-2)' }}>{formatDate(inv.issueDate)}</td>
                  <td style={{ color: 'var(--text-2)' }}>{formatDate(inv.dueDate)}</td>
                  <td className="text-right mono">{formatRupees(inv.total)}</td>
                  <td className="text-right mono" style={{ color: inv.balanceDue > 0 ? 'var(--orange)' : 'var(--green)', fontWeight: 600 }}>
                    {formatRupees(inv.balanceDue)}
                  </td>
                  <td><StatusBadge status={inv.status} isArchived={inv.isArchived} /></td>
                  <td>
                    <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/invoices/${inv._id}`)}>
                      View →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showNewModal && (
        <NewInvoiceModal
          onClose={() => setShowNewModal(false)}
          onSubmit={handleCreate}
          loading={creating}
        />
      )}
    </>
  );
}
