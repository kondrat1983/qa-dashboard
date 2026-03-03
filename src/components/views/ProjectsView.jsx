import { motion } from 'framer-motion';
import DonutChart from '../charts/DonutChart';
import { buildProjectList, filterUpdates, filterHotfixes } from '../../utils/dataHelpers';
import { ROLE_ADMIN } from '../../utils/constants';

const container = { hidden: {}, visible: { transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

export default function ProjectsView({ data, year, role, onSelectProject, onAddProject }) {
  const projects = buildProjectList(data, year, 'qaMissRate');

  function statusColor(kpi) {
    if (kpi.qaMissRate > 0) return 'var(--miss)';
    if (kpi.hotfixRate > 0) return 'var(--hotfix)';
    return 'var(--clean)';
  }

  return (
    <div className="page-content">
      <div className="section-hdr">
        <div className="section-title">
          <svg viewBox="0 0 24 24"><path d="M3 7h18M3 12h18M3 17h18"/></svg>
          Projects ({projects.length})
        </div>
        {role === ROLE_ADMIN && (
          <button className="btn btn-primary btn-sm" onClick={onAddProject}>
            <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
            New Project
          </button>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📦</div>
          <div className="empty-state-title">No projects yet</div>
          <div className="empty-state-sub">Add a project to get started</div>
        </div>
      ) : (
        <motion.div className="projects-grid" variants={container} initial="hidden" animate="visible">
          {projects.map(p => {
            const cleanCount  = p.kpi.total - countWith(data, p.id, year, 'hotfix');
            const hotfixCount = countWith(data, p.id, year, 'hotfix');
            const missCount   = countWith(data, p.id, year, 'miss');

            return (
              <motion.div
                key={p.id}
                className="project-card"
                variants={item}
                onClick={() => onSelectProject(p.id)}
                style={{ borderLeft: `3px solid ${statusColor(p.kpi)}` }}
              >
                <div className="project-card-name">{p.name}</div>

                <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                  <DonutChart
                    clean={cleanCount}
                    hotfix={hotfixCount - missCount}
                    qaMiss={missCount}
                    size={72}
                  />
                  <div className="project-card-kpis">
                    <div className="proj-kpi">
                      <div className="proj-kpi-val" style={{ color: 'var(--clean)' }}>{p.kpi.cleanRate}%</div>
                      <div className="proj-kpi-lbl">Clean</div>
                    </div>
                    <div className="proj-kpi">
                      <div className="proj-kpi-val" style={{ color: 'var(--hotfix)' }}>{p.kpi.hotfixRate}%</div>
                      <div className="proj-kpi-lbl">Hotfix</div>
                    </div>
                    <div className="proj-kpi">
                      <div className="proj-kpi-val" style={{ color: p.kpi.qaMissRate > 0 ? 'var(--miss)' : 'var(--t3)' }}>
                        {p.kpi.qaMissRate}%
                      </div>
                      <div className="proj-kpi-lbl">QA Miss</div>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span className="pill pill-neutral">{p.kpi.total} updates</span>
                  {p.kpi.qaMissCount > 0 && <span className="pill pill-miss">{p.kpi.qaMissCount} miss</span>}
                  {p.kpi.hotfixCount > 0 && <span className="pill pill-hotfix">{p.kpi.hotfixCount} hotfixes</span>}
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </div>
  );
}

// Helper: count updates with at least one hotfix / qaMiss for a project
function countWith(data, projectId, year, type) {
  const updates  = filterUpdates(data, { year, projectId });
  const hotfixes = filterHotfixes(data, updates.map(u => u.id));
  if (type === 'miss')   return updates.filter(u => hotfixes.some(h => h.updateId === u.id && h.qaMiss)).length;
  if (type === 'hotfix') return updates.filter(u => hotfixes.some(h => h.updateId === u.id)).length;
  return 0;
}
