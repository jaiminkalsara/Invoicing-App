import { useNavigate, useLocation } from 'react-router-dom';

const GridIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
    <rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" />
  </svg>
);

const ArchiveIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="21 8 21 21 3 21 3 8" />
    <rect x="1" y="3" width="22" height="5" />
    <line x1="10" y1="12" x2="14" y2="12" />
  </svg>
);

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path) => location.pathname === path || location.search.includes(path.split('?')[1] || '___');

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">IF</div>
        <span className="brand-name">InvoiceFlow</span>
      </div>

      <nav className="sidebar-nav">
        <button
          className={`nav-link ${location.pathname === '/' && !location.search.includes('archived') ? 'active' : ''}`}
          onClick={() => navigate('/')}
        >
          <GridIcon />
          Dashboard
        </button>
        <button
          className={`nav-link ${location.search.includes('archived=true') ? 'active' : ''}`}
          onClick={() => navigate('/?archived=true')}
        >
          <ArchiveIcon />
          Archived
        </button>
      </nav>

      <div className="sidebar-footer">InvoiceFlow v1.0</div>
    </aside>
  );
}
