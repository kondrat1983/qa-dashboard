import { motion } from 'framer-motion';
import KpiCard from '../KpiCard';
import DonutChart from '../charts/DonutChart';
import LineChart from '../charts/LineChart';
import {
  calcKpis, filterUpdates, filterHotfixes, buildPeriodChart,
  buildProjectList, buildSparkline, getAllYears,
} from '../../utils/dataHelpers';

export default function DashboardView({ data, year, granularity }) {
  const updates  = filterUpdates(data, { year });
  const hotfixes = filterHotfixes(data, updates.map(u => u.id));
  const kpi      = calcKpis(updates, hotfixes);
  const chart    = buildPeriodChart(updates, hotfixes, granularity);

  const cleanSpark   = chart.map(d => d.cleanRate);
  const hotfixSpark  = chart.map(d => d.hotfixRate);
  const missSpark    = chart.map(d => d.qaMissRate);

  const projects = buildProjectList(data, year, 'qaMissRate');
  const worst = projects.slice(0, 3).filter(p => p.kpi.qaMissRate > 0);
  const best  = [...projects].sort((a,b) => a.kpi.qaMissRate - b.kpi.qaMissRate).slice(0, 3).filter(p => p.kpi.total > 0);

  return (
    <div className="page-content">
      {/* KPI cards */}
      <div className="kpi-grid">
        <KpiCard
          label="Clean Update Rate"
          value={kpi.cleanRate}
          sub={`${kpi.total - (updates.filter(u => hotfixes.some(h => h.updateId === u.id)).length)} of ${kpi.total} updates`}
          accent="clean"
          spark={cleanSpark}
          sparkColor="var(--clean)"
          delay={0}
        />
        <KpiCard
          label="Hotfix Rate"
          value={kpi.hotfixRate}
          sub={`${kpi.hotfixCount} hotfixes total`}
          accent="hotfix"
          spark={hotfixSpark}
          sparkColor="var(--hotfix)"
          delay={0.05}
        />
        <KpiCard
          label="QA Miss Rate"
          value={kpi.qaMissRate}
          sub={`${kpi.qaMissCount} QA misses`}
          accent="miss"
          spark={missSpark}
          sparkColor="var(--miss)"
          delay={0.1}
        />
        <KpiCard
          label="Total Updates"
          value={kpi.total}
          unit=""
          sub={`${data.projects?.length || 0} projects`}
          accent="blue"
          delay={0.15}
        />
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 20, marginBottom: 24 }}>
        <motion.div
          className="card"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          <div className="card-title">Release Trend</div>
          <LineChart data={chart} height={180}/>
        </motion.div>

        <motion.div
          className="card"
          style={{ width: 200, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.25 }}
        >
          <div className="card-title" style={{ textAlign: 'center' }}>Update Health</div>
          <DonutChart
            clean={kpi.total - updates.filter(u => hotfixes.some(h => h.updateId === u.id)).length}
            hotfix={updates.filter(u => hotfixes.some(h => h.updateId === u.id) && !hotfixes.some(h => h.updateId === u.id && h.qaMiss)).length}
            qaMiss={updates.filter(u => hotfixes.some(h => h.updateId === u.id && h.qaMiss)).length}
            size={130}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 10, width: '100%' }}>
            {[
              { color: 'var(--clean)',  label: 'Clean' },
              { color: 'var(--hotfix)', label: 'Has Hotfix' },
              { color: 'var(--miss)',   label: 'QA Miss' },
            ].map(l => (
              <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: l.color, flexShrink: 0 }}/>
                <span style={{ fontSize: 11, color: 'var(--t3)' }}>{l.label}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Best / Worst */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <motion.div className="card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 }}>
          <div className="card-title">⚠ Highest QA Miss Rate</div>
          {worst.length === 0
            ? <div className="empty-state" style={{ padding: 16 }}><div className="empty-state-icon">🎉</div><div className="empty-state-title">No QA misses!</div></div>
            : <table className="tbl">
                <thead><tr><th>Project</th><th>QA Miss</th><th>Updates</th></tr></thead>
                <tbody>
                  {worst.map(p => (
                    <tr key={p.id}>
                      <td><strong>{p.name}</strong></td>
                      <td><span className="text-miss font-bold">{p.kpi.qaMissRate}%</span></td>
                      <td className="text-muted">{p.kpi.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
          }
        </motion.div>

        <motion.div className="card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.35 }}>
          <div className="card-title">✓ Best Clean Rate</div>
          {best.length === 0
            ? <div className="empty-state" style={{ padding: 16 }}><div className="empty-state-title">No data</div></div>
            : <table className="tbl">
                <thead><tr><th>Project</th><th>Clean Rate</th><th>Updates</th></tr></thead>
                <tbody>
                  {best.map(p => (
                    <tr key={p.id}>
                      <td><strong>{p.name}</strong></td>
                      <td><span className="text-clean font-bold">{p.kpi.cleanRate}%</span></td>
                      <td className="text-muted">{p.kpi.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
          }
        </motion.div>
      </div>
    </div>
  );
}
