import { useState } from 'react';
import { motion } from 'framer-motion';
import KpiCard from '../KpiCard';
import LineChart from '../charts/LineChart';
import DonutChart from '../charts/DonutChart';
import {
  filterByDateRange, filterHotfixes, calcKpis, buildPeriodChart,
} from '../../utils/dataHelpers';

function PeriodPanel({ data, label, from, to, granularity, projectId }) {
  let updates = data.updates || [];
  if (projectId) updates = updates.filter(u => u.projectId === projectId);
  updates = filterByDateRange(updates, from, to);
  const hotfixes = filterHotfixes(data, updates.map(u => u.id));
  const kpi = calcKpis(updates, hotfixes);
  const chart = buildPeriodChart(updates, hotfixes, granularity);

  return (
    <div>
      <div className="compare-period-hdr">
        {label || (from && to ? `${from} → ${to}` : from || to || 'All time')}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
        <KpiCard label="Clean Rate"   value={kpi.cleanRate}  accent="clean"  sub={`${kpi.total} updates`}/>
        <KpiCard label="QA Miss Rate" value={kpi.qaMissRate} accent="miss"   sub={`${kpi.qaMissCount} misses`}/>
        <KpiCard label="Hotfix Rate"  value={kpi.hotfixRate} accent="hotfix" sub={`${kpi.hotfixCount} hotfixes`}/>
        <KpiCard label="Updates"      value={kpi.total} unit="" accent="blue"/>
      </div>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-title">Trend</div>
        <LineChart data={chart} height={140}/>
      </div>
      <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <DonutChart
          clean={updates.filter(u => !hotfixes.some(h => h.updateId === u.id)).length}
          hotfix={updates.filter(u => hotfixes.some(h => h.updateId === u.id) && !hotfixes.some(h => h.updateId === u.id && h.qaMiss)).length}
          qaMiss={updates.filter(u => hotfixes.some(h => h.updateId === u.id && h.qaMiss)).length}
          size={100}
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {[
            { color: 'var(--clean)',  label: 'Clean', val: kpi.cleanRate },
            { color: 'var(--hotfix)', label: 'Hotfix', val: kpi.hotfixRate },
            { color: 'var(--miss)',   label: 'QA Miss', val: kpi.qaMissRate },
          ].map(l => (
            <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: l.color, flexShrink: 0 }}/>
              <span style={{ fontSize: 11, color: 'var(--t2)', width: 60 }}>{l.label}</span>
              <span style={{ fontSize: 12, fontWeight: 700, color: l.color }}>{l.val}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function CompareView({ data, granularity }) {
  const thisYear = new Date().getFullYear();
  const [fromA, setFromA] = useState(`${thisYear - 1}-01-01`);
  const [toA,   setToA]   = useState(`${thisYear - 1}-12-31`);
  const [fromB, setFromB] = useState(`${thisYear}-01-01`);
  const [toB,   setToB]   = useState(`${thisYear}-12-31`);
  const [projectId, setProjectId] = useState('');

  return (
    <div className="page-content">
      {/* Controls */}
      <motion.div className="card" style={{ marginBottom: 20 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="card-title">Comparison Settings</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          <div className="form-row" style={{ marginBottom: 0 }}>
            <label>Project (optional)</label>
            <select value={projectId} onChange={e => setProjectId(e.target.value)}>
              <option value="">All Projects</option>
              {(data.projects || []).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="form-row" style={{ marginBottom: 0 }}>
            <label>Period A — From</label>
            <input type="date" value={fromA} onChange={e => setFromA(e.target.value)}/>
          </div>
          <div className="form-row" style={{ marginBottom: 0 }}>
            <label>Period A — To</label>
            <input type="date" value={toA} onChange={e => setToA(e.target.value)}/>
          </div>
          <div className="form-row" style={{ marginBottom: 0 }}>
            <label>Period B — From</label>
            <input type="date" value={fromB} onChange={e => setFromB(e.target.value)}/>
          </div>
          <div className="form-row" style={{ marginBottom: 0 }}>
            <label>Period B — To</label>
            <input type="date" value={toB} onChange={e => setToB(e.target.value)}/>
          </div>
        </div>
      </motion.div>

      {/* Side-by-side panels */}
      <div className="compare-grid">
        <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
          <PeriodPanel data={data} label={`Period A: ${fromA} → ${toA}`} from={fromA} to={toA} granularity={granularity} projectId={projectId}/>
        </motion.div>
        <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
          <PeriodPanel data={data} label={`Period B: ${fromB} → ${toB}`} from={fromB} to={toB} granularity={granularity} projectId={projectId}/>
        </motion.div>
      </div>
    </div>
  );
}
