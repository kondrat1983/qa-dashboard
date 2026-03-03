import { motion } from 'framer-motion';

export default function DonutChart({ clean = 0, hotfix = 0, qaMiss = 0, size = 120 }) {
  const total = clean + hotfix + qaMiss;
  const cx = size / 2, cy = size / 2;
  const r = size * 0.36;
  const circ = 2 * Math.PI * r;
  const stroke = size * 0.12;

  const segments = [
    { value: clean,  color: 'var(--clean)',  label: 'Clean' },
    { value: hotfix, color: 'var(--hotfix)', label: 'Hotfix' },
    { value: qaMiss, color: 'var(--miss)',   label: 'QA Miss' },
  ].filter(s => s.value > 0);

  if (total === 0) {
    return (
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--border2)" strokeWidth={stroke}/>
        <text x={cx} y={cy+5} textAnchor="middle" fill="var(--t3)" fontSize={size*0.1}>—</text>
      </svg>
    );
  }

  let offset = 0;
  const arcs = segments.map(s => {
    const len = (s.value / total) * circ;
    const arc = { ...s, dashArray: `${len} ${circ - len}`, dashOffset: -offset };
    offset += len;
    return arc;
  });

  // Clean Rate = updates without any QA Miss (hotfixes alone don't reduce clean rate)
  const pct = total > 0 ? Math.round(((clean + hotfix) / total) * 100) : 0;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* Track */}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--border)" strokeWidth={stroke}/>
      {/* Segments */}
      {arcs.map((a, i) => (
        <motion.circle
          key={i}
          cx={cx} cy={cy} r={r}
          fill="none"
          stroke={a.color}
          strokeWidth={stroke}
          strokeLinecap="butt"
          style={{ transformOrigin: `${cx}px ${cy}px`, rotate: '-90deg' }}
          strokeDasharray={a.dashArray}
          strokeDashoffset={a.dashOffset}
          initial={{ strokeDasharray: `0 ${circ}` }}
          animate={{ strokeDasharray: a.dashArray }}
          transition={{ duration: 0.9, ease: 'easeOut', delay: i * 0.15 }}
        />
      ))}
      {/* Center */}
      <text x={cx} y={cy - 4} textAnchor="middle" fill="var(--t1)" fontSize={size*0.17} fontWeight="700">{pct}%</text>
      <text x={cx} y={cy + size*0.1} textAnchor="middle" fill="var(--t3)" fontSize={size*0.085}>clean</text>
    </svg>
  );
}
