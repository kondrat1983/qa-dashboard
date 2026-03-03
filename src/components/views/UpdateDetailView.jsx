import { motion } from 'framer-motion';
import { ROLE_ADMIN, ROLE_EDITOR } from '../../utils/constants';

export default function UpdateDetailView({ data, updateId, role, onEditUpdate, onAddHotfix, onEditHotfix }) {
  const update  = data.updates?.find(u => u.id === updateId);
  const project = data.projects?.find(p => p.id === update?.projectId);
  const hotfixes = (data.hotfixes || []).filter(h => h.updateId === updateId);

  if (!update) return (
    <div className="page-content">
      <div className="empty-state"><div className="empty-state-title">Update not found</div></div>
    </div>
  );

  const hasMiss   = hotfixes.some(h => h.qaMiss);
  const statusColor = hasMiss ? 'var(--miss)' : hotfixes.length > 0 ? 'var(--hotfix)' : 'var(--clean)';
  const statusLabel = hasMiss ? 'QA Miss' : hotfixes.length > 0 ? 'Has Hotfixes' : 'Clean';

  return (
    <div className="page-content">
      <motion.div className="card" style={{ marginBottom: 20 }} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ fontSize: 11, color: 'var(--t3)', marginBottom: 4 }}>{project?.name}</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--t1)' }}>Update {update.version}</div>
            <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <span className={`pill pill-${hasMiss ? 'miss' : hotfixes.length > 0 ? 'hotfix' : 'clean'}`}>{statusLabel}</span>
              {update.relStatus && <span className="pill pill-neutral">{update.relStatus}</span>}
              {update.subStatus && <span className="pill pill-neutral">Sub: {update.subStatus}</span>}
            </div>
          </div>
          {(role === ROLE_ADMIN || role === ROLE_EDITOR) && (
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => onEditUpdate(update)}>Edit</button>
              <button className="btn btn-primary btn-sm" onClick={onAddHotfix}>
                <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
                Add Hotfix
              </button>
            </div>
          )}
        </div>
      </motion.div>

      {/* Dates + platforms */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
        <motion.div className="card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
          <div className="card-title">Dates</div>
          <table className="tbl">
            <tbody>
              <tr><td className="text-muted">Submitted</td><td><strong>{update.subDate || '—'}</strong></td></tr>
              <tr><td className="text-muted">Released</td><td><strong>{update.relDate || '—'}</strong></td></tr>
              <tr><td className="text-muted">Sub Status</td><td><strong>{update.subStatus || '—'}</strong></td></tr>
              <tr><td className="text-muted">Rel Status</td><td><strong>{update.relStatus || '—'}</strong></td></tr>
            </tbody>
          </table>
        </motion.div>

        <motion.div className="card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}>
          <div className="card-title">Platforms ({update.platforms?.length || 0})</div>
          <div className="platform-tags" style={{ gap: 6 }}>
            {(update.platforms || []).map(p => (
              <div key={p.store} className="platform-tag" style={{ fontSize: 11, padding: '3px 8px' }}>
                {p.store}
                {p.relDate && <span style={{ color: 'var(--t3)', marginLeft: 4 }}>{p.relDate}</span>}
              </div>
            ))}
          </div>
          {update.notes && (
            <div style={{ marginTop: 12, fontSize: 12, color: 'var(--t2)', borderTop: '1px solid var(--border)', paddingTop: 10 }}>
              {update.notes}
            </div>
          )}
        </motion.div>
      </div>

      {/* Hotfixes */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
        <div className="section-hdr mb-3">
          <div className="section-title">
            <svg viewBox="0 0 24 24"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
            Hotfixes ({hotfixes.length})
          </div>
          {(role === ROLE_ADMIN || role === ROLE_EDITOR) && (
            <button className="btn btn-primary btn-sm" onClick={onAddHotfix}>
              <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
              Add Hotfix
            </button>
          )}
        </div>

        {hotfixes.length === 0 ? (
          <div className="empty-state" style={{ padding: 24 }}>
            <div className="empty-state-icon">✓</div>
            <div className="empty-state-title">No hotfixes</div>
            <div className="empty-state-sub">This update was released without hotfixes</div>
          </div>
        ) : (
          <div className="detail-list">
            {hotfixes.map(h => (
              <div key={h.id} className="detail-row" style={{ cursor: role !== 'viewer' ? 'pointer' : 'default' }}
                onClick={() => (role === ROLE_ADMIN || role === ROLE_EDITOR) && onEditHotfix(h)}>
                <div className="detail-row-dot" style={{ background: h.qaMiss ? 'var(--miss)' : 'var(--hotfix)' }}/>
                <div className="detail-row-main">
                  <div className="detail-row-version">
                    Hotfix {h.version}
                    {h.qaMiss && <span className="pill pill-miss" style={{ marginLeft: 8, fontSize: 10 }}>QA Miss</span>}
                  </div>
                  <div className="detail-row-meta">
                    {h.relDate && <span>Released {h.relDate}</span>}
                    {h.subDate && !h.relDate && <span>Submitted {h.subDate}</span>}
                    {h.relStatus && <span>{h.relStatus}</span>}
                    {h.description && <span style={{ maxWidth: 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.description}</span>}
                  </div>
                </div>
                <div className="detail-row-right">
                  {h.platforms && h.platforms.length > 0 && (
                    <div className="platform-tags">
                      {h.platforms.slice(0,3).map(p => <span key={p.store} className="platform-tag">{p.store}</span>)}
                      {h.platforms.length > 3 && <span className="platform-tag">+{h.platforms.length-3}</span>}
                    </div>
                  )}
                  {(role === ROLE_ADMIN || role === ROLE_EDITOR) && (
                    <svg viewBox="0 0 24 24" style={{ width: 14, height: 14, fill: 'none', stroke: 'var(--t3)', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }}>
                      <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                    </svg>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
