import { motion } from 'framer-motion';
import SparkLine from './charts/SparkLine';

export default function KpiCard({ label, value, unit = '%', sub, accent, spark, sparkColor, trend, trendLabel, delay = 0 }) {
  const trendCls = trend > 0 ? 'trend-up' : trend < 0 ? 'trend-down' : 'trend-flat';
  const trendArrow = trend > 0 ? '↑' : trend < 0 ? '↓' : '—';

  return (
    <motion.div
      className={`kpi-card ${accent ? `accent-${accent}` : ''}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
    >
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">
        {value !== undefined ? value : '—'}
        {unit && <span style={{ fontSize: 16, fontWeight: 400, color: 'var(--t3)', marginLeft: 2 }}>{unit}</span>}
      </div>
      {sub && <div className="kpi-sub">{sub}</div>}
      <div className="kpi-footer">
        {spark && spark.length > 1 && (
          <div className="kpi-spark">
            <SparkLine data={spark} color={sparkColor || 'var(--accent)'} height={32} width={90}/>
          </div>
        )}
        {trend !== undefined && (
          <span className={`trend-chip ${trendCls}`}>
            {trendArrow} {Math.abs(trend)}{unit}
            {trendLabel && <span style={{ fontWeight: 400, marginLeft: 2 }}>{trendLabel}</span>}
          </span>
        )}
      </div>
    </motion.div>
  );
}
