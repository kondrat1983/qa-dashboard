import { ROLE_ADMIN, ROLE_EDITOR, ROLE_VIEWER, GRANULARITIES } from '../utils/constants';

function RoleBadge({ role }) {
  const map = {
    [ROLE_ADMIN]:  { label: '🔑 Admin',  cls: 'role-admin'  },
    [ROLE_EDITOR]: { label: '✏️ Editor', cls: 'role-editor' },
    [ROLE_VIEWER]: { label: '👁 Viewer', cls: 'role-viewer' },
  };
  const { label, cls } = map[role] || map[ROLE_VIEWER];
  return <span className={`role-badge ${cls}`}>{label}</span>;
}

export default function Topbar({
  title, breadcrumb,
  year, years, onYearChange,
  granularity, onGranChange,
  role, onRoleClick,
  // admin / editor actions
  onAddProject, onAddUpdate, onAddHotfix,
  onExport, onImport,
  showGranularity = true,
  onBack,
}) {
  return (
    <header className="topbar">
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 10 }}>
        {onBack && (
          <button
            className="btn btn-ghost btn-sm"
            onClick={onBack}
            style={{ padding: '4px 8px', flexShrink: 0 }}
            title="Back"
          >
            <svg viewBox="0 0 24 24" style={{ width: 14, height: 14 }}><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
            Back
          </button>
        )}
        <div>
          {breadcrumb && (
            <div style={{ fontSize: 11, color: 'var(--t3)', marginBottom: 1 }}>{breadcrumb}</div>
          )}
          <div className="topbar-title">{title}</div>
        </div>
      </div>

      {/* Period controls */}
      <div className="period-bar">
        {years && years.length > 0 && (
          <select className="period-select" value={year} onChange={e => onYearChange(e.target.value)}>
            <option value="all">All Years</option>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        )}

        {showGranularity && GRANULARITIES.length > 1 && (
          <div className="granularity-tabs">
            {GRANULARITIES.map(g => (
              <button
                key={g.id}
                className={`gran-tab ${granularity === g.id ? 'active' : ''}`}
                onClick={() => onGranChange(g.id)}
              >
                {g.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="topbar-controls">
        {role === ROLE_ADMIN && (
          <>
            {onAddProject && (
              <button className="btn btn-ghost btn-sm" onClick={onAddProject}>
                <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
                Project
              </button>
            )}
            {onAddUpdate && (
              <button className="btn btn-ghost btn-sm" onClick={onAddUpdate}>
                <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
                Update
              </button>
            )}
            {onExport && (
              <button className="btn btn-ghost btn-sm" onClick={onExport}>
                <svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
                Export
              </button>
            )}
            {onImport && (
              <label className="btn btn-ghost btn-sm" style={{ cursor: 'pointer' }}>
                <svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>
                Import XLSX
                <input type="file" accept=".xlsx,.xls,.xlsm,.json" style={{ display: 'none' }} onChange={onImport} />
              </label>
            )}
          </>
        )}

        {(role === ROLE_EDITOR) && onAddUpdate && (
          <button className="btn btn-ghost btn-sm" onClick={onAddUpdate}>
            <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
            Add Update
          </button>
        )}

        <button className={`role-badge ${role === ROLE_ADMIN ? 'role-admin' : role === ROLE_EDITOR ? 'role-editor' : 'role-viewer'}`} onClick={onRoleClick}>
          <RoleBadge role={role} />
        </button>
      </div>
    </header>
  );
}
