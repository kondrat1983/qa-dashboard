import { motion } from 'framer-motion';
import DonutChart from '../charts/DonutChart';
import LineChart from '../charts/LineChart';
import KpiCard from '../KpiCard';
import {
  filterUpdates, filterHotfixes, calcKpis, buildPeriodChart, updateYear,
} from '../../utils/dataHelpers';
import { ROLE_ADMIN, ROLE_EDITOR } from '../../utils/constants';

export default function ProjectDetailView({ data, projectId, year, granularity, role, onSelectUpdate, onAddUpdate, onEditProject, onDeleteProject }) {
  const project  = data.projects?.find(p => p.id === projectId);
  const updates  = filterUpdates(data, { year, projectId });
  const hotfixes = filterHotfixes(data, updates.map(u => u.id));
  const kpi      = calcKpis(updates, hotfixes);
  const chart    = buildPeriodChart(updates, hotfixes, granularity);

  if (!project) return <div className="page-content"><div className="empty-state"><div className="empty-state-title">Project not found</div></div></div>;

  // Sort updates newest-first for timeline
  const sortedUpdates = [...updates].sort((a, b) => {
    const da = a.relDate || a.subDate || '';
    const db = b.relDate || b.subDate || '';
    return db.localeCompare(da);
  });

  function dotClass(u) {
    const hs = hotfixes.filter(h => h.updateId === u.id);
    if (hs.some(h => h.qaMiss)) return 'ts-dot-miss';
    if (hs.length > 0)           return 'ts-dot-hotfix';
    return 'ts-dot-clean';
  }

  function pillClass(u) {
    const hs = hotfixes.filter(h => h.updateId === u.id);
    if (hs.some(h => h.qaMiss)) return 'pill-miss';
    if (hs.length > 0)           return 'pill-hotfix';
    return 'pill-clean';
  }
  function pillLabel(u) {
    const hs = hotfixes.filter(h => h.updateId === u.id);
    if (hs.some(h => h.qaMiss)) return 'QA Miss';
    if (hs.length > 0)           return `${hs.length} Hotfix`;
    return 'Clean';
  }

  return (
    <div className="page-content">
      {/* Project header */}
      <motion.div className="card" style={{ marginBottom: 20 }} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--t1)' }}>{project.name}</div>
            <div style={{ fontSize: 12, color: 'var(--t3)', marginTop: 4 }}>
              {kpi.total} updates · {year !== 'all' ? year : 'All Years'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {(role === ROLE_ADMIN || role === ROLE_EDITOR) && (
              <button className="btn btn-primary btn-sm" onClick={onAddUpdate}>
                <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
                Add Update
              </button>
            )}
            {role === ROLE_ADMIN && (
              <>
                <button className="btn btn-ghost btn-sm" onClick={onEditProject}>Edit</button>
                <button className="btn btn-danger btn-sm" onClick={onDeleteProject}>Delete</button>
              </>
            )}
          </div>
        </div>
      </motion.div>

      {/* KPI row */}
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: 20 }}>
        <KpiCard label="Clean Rate"   value={kpi.cleanRate}  accent="clean"  delay={0}    sub={`${kpi.total} updates`}/>
        <KpiCard label="Hotfix Rate"  value={kpi.hotfixRate} accent="hotfix" delay={0.05} sub={`${kpi.hotfixCount} hotfixes`}/>
        <KpiCard label="QA Miss Rate" value={kpi.qaMissRate} accent="miss"   delay={0.1}  sub={`${kpi.qaMissCount} misses`}/>
        <KpiCard label="Total Updates" value={kpi.total} unit="" accent="blue" delay={0.15}/>
      </div>

      {/* Chart + Donut */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 16, marginBottom: 20 }}>
        <motion.div className="card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
          <div className="card-title">Release Trend</div>
          <LineChart data={chart} height={160}/>
        </motion.div>
        <motion.div className="card" style={{ width: 170, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }}>
          <div className="card-title" style={{ textAlign: 'center' }}>Health</div>
          <DonutChart
            clean={updates.filter(u => !hotfixes.some(h => h.updateId === u.id)).length}
            hotfix={updates.filter(u => hotfixes.some(h => h.updateId === u.id) && !hotfixes.some(h => h.updateId === u.id && h.qaMiss)).length}
            qaMiss={updates.filter(u => hotfixes.some(h => h.updateId === u.id && h.qaMiss)).length}
            size={110}
          />
        </motion.div>
      </div>

      {/* Horizontal timeline */}
      <motion.div className="card" style={{ marginBottom: 20 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
        <div className="section-hdr mb-3">
          <div className="section-title">
            <svg viewBox="0 0 24 24"><path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            Update Timeline
          </div>
        </div>
        {sortedUpdates.length === 0
          ? <div className="empty-state"><div className="empty-state-icon">📋</div><div className="empty-state-title">No updates</div></div>
          : <div className="timeline-strip">
              {[...sortedUpdates].reverse().map((u, i) => (
                <div key={u.id} className="ts-item" onClick={() => onSelectUpdate(u.id)}>
                  <div className="ts-connector"/>
                  <div className={`ts-dot ${dotClass(u)}`}/>
                  <div className="ts-version">{u.version}</div>
                  <div className="ts-label">{(u.relDate || u.subDate || '').slice(0, 7)}</div>
                </div>
              ))}
            </div>
        }
      </motion.div>

      {/* Updates list */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}>
        <div className="section-hdr mb-3">
          <div className="section-title">All Updates ({sortedUpdates.length})</div>
        </div>
        <div className="detail-list">
          {sortedUpdates.map(u => {
            const hs = hotfixes.filter(h => h.updateId === u.id);
            const hasMiss = hs.some(h => h.qaMiss);
            const dotColor = hasMiss ? 'var(--miss)' : hs.length > 0 ? 'var(--hotfix)' : 'var(--clean)';

            return (
              <div key={u.id} className="detail-row" onClick={() => onSelectUpdate(u.id)}>
                <div className="detail-row-dot" style={{ background: dotColor }}/>
                <div className="detail-row-main">
                  <div className="detail-row-version">{u.version}</div>
                  <div className="detail-row-meta">
                    {u.relDate && <span>Released {u.relDate}</span>}
                    {u.subDate && !u.relDate && <span>Submitted {u.subDate}</span>}
                    {u.relStatus && <span>{u.relStatus}</span>}
                    {hs.length > 0 && <span>{hs.length} hotfix{hs.length > 1 ? 'es' : ''}</span>}
                  </div>
                </div>
                <div className="detail-row-right">
                  {u.platforms && u.platforms.length > 0 && (
                    <div className="platform-tags">
                      {u.platforms.slice(0,4).map(p => <span key={p.store} className="platform-tag">{p.store}</span>)}
                      {u.platforms.length > 4 && <span className="platform-tag">+{u.platforms.length-4}</span>}
                    </div>
                  )}
                  <span className={`pill pill-${hasMiss ? 'miss' : hs.length > 0 ? 'hotfix' : 'clean'}`}>
                    {pillLabel(u)}
                  </span>
                  <svg viewBox="0 0 24 24" style={{ width: 14, height: 14, fill: 'none', stroke: 'var(--t3)', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }}>
                    <path d="M9 18l6-6-6-6"/>
                  </svg>
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
