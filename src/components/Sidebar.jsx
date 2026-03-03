export default function Sidebar({ view, onNav, role, onRoleClick }) {
  const nav = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: (
        <svg viewBox="0 0 24 24">
          <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
          <rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
        </svg>
      ),
    },
    {
      id: 'projects',
      label: 'Projects',
      icon: (
        <svg viewBox="0 0 24 24">
          <path d="M3 7h18M3 12h18M3 17h18"/>
        </svg>
      ),
    },
    {
      id: 'compare',
      label: 'Compare',
      icon: (
        <svg viewBox="0 0 24 24">
          <path d="M18 20V10M12 20V4M6 20v-6"/>
        </svg>
      ),
    },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">Q</div>

      <nav className="sidebar-nav">
        {nav.map(n => (
          <button
            key={n.id}
            className={`nav-btn ${view === n.id || (view === 'detail' && n.id === 'projects') ? 'active' : ''}`}
            onClick={() => onNav(n.id)}
          >
            {n.icon}
            <span className="tooltip">{n.label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-bottom">
        {/* Role indicator */}
        <button className="nav-btn" onClick={onRoleClick} title="Switch role">
          <svg viewBox="0 0 24 24">
            <path d="M12 11c2.21 0 4-1.79 4-4S14.21 3 12 3 8 4.79 8 7s1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
          </svg>
          <span className="tooltip">
            {role === 'admin' ? 'Admin' : role === 'editor' ? 'Editor' : 'Viewer'} — click to switch
          </span>
        </button>
      </div>
    </aside>
  );
}
