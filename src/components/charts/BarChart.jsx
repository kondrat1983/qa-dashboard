import { useRef, useState, useEffect } from 'react';
import { motion } from 'framer-motion';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function formatPeriodLabel(period) {
  const s = String(period);
  // "2024-06" → "Jun '24"
  const mMatch = s.match(/^(\d{4})-(\d{2})$/);
  if (mMatch) {
    const yr = mMatch[1].slice(2);
    const mo = parseInt(mMatch[2], 10) - 1;
    return `${MONTHS[mo]} '${yr}`;
  }
  // "2024-Q2" → "Q2 '24"
  const qMatch = s.match(/^(\d{4})-(Q\d)$/);
  if (qMatch) return `${qMatch[2]} '${qMatch[1].slice(2)}`;
  // "2024-H1" → "H1 '24"
  const hMatch = s.match(/^(\d{4})-(H\d)$/);
  if (hMatch) return `${hMatch[2]} '${hMatch[1].slice(2)}`;
  // "2024" → "'24"
  const yMatch = s.match(/^(\d{4})$/);
  if (yMatch) return `'${yMatch[1].slice(2)}`;
  return s;
}

export default function BarChart({ data = [], height = 160 }) {
  const wrapRef = useRef(null);
  const [containerW, setContainerW] = useState(600);

  useEffect(() => {
    if (!wrapRef.current) return;
    const ro = new ResizeObserver(entries => {
      const w = entries[0]?.contentRect?.width;
      if (w > 0) setContainerW(w);
    });
    ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, []);

  if (!data.length) return null;

  const pad = 40;
  const gap = 6;
  const totalBars = data.length;

  // Dynamic bar width — fills the container, clamped to [14, 56]
  const rawBarW = (containerW - pad * 2 - gap * (totalBars - 1)) / totalBars;
  const barW = Math.max(14, Math.min(56, rawBarW));

  const usedW = pad * 2 + totalBars * barW + (totalBars - 1) * gap;
  const svgW  = Math.max(usedW, containerW);

  const maxVal = Math.max(...data.map(d => (d.cleanRate||0) + (d.hotfixRate||0)), 1);
  const chartH = height - 40;

  function barHeight(pct) {
    return (pct / 100) * chartH;
  }

  // Skip labels when too crowded — show at most 12
  const labelStep = Math.ceil(totalBars / 12);

  return (
    <div ref={wrapRef} className="bar-chart-wrap" style={{ width: '100%', overflow: 'hidden' }}>
      <svg
        width="100%"
        height={height}
        viewBox={`0 0 ${svgW} ${height}`}
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Horizontal guides */}
        {[0, 25, 50, 75, 100].map(v => {
          const y = 16 + chartH - barHeight(v);
          return (
            <g key={v}>
              <line
                x1={pad} y1={y} x2={svgW - pad / 2} y2={y}
                stroke="var(--border)" strokeWidth="1"
                strokeDasharray={v === 0 ? '0' : '3 3'}
              />
              <text x={pad - 4} y={y + 3} textAnchor="end" fill="var(--t3)" fontSize="9">
                {v}%
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const x     = pad + i * (barW + gap);
          const cleanH  = barHeight(d.cleanRate || 0);
          const hotfixH = barHeight(d.hotfixRate || 0);
          const baseY   = 16 + chartH;
          const showLabel = i % labelStep === 0;

          return (
            <g key={d.period}>
              {/* Clean bar */}
              <motion.rect
                x={x} y={baseY - cleanH} width={barW} height={cleanH}
                fill="var(--clean)" opacity="0.85" rx="2"
                initial={{ height: 0, y: baseY }}
                animate={{ height: cleanH, y: baseY - cleanH }}
                transition={{ duration: 0.5, ease: 'easeOut', delay: i * 0.02 }}
              />
              {/* Hotfix overlay */}
              {hotfixH > 0 && (
                <motion.rect
                  x={x} y={baseY - hotfixH} width={barW} height={hotfixH}
                  fill="var(--hotfix)" opacity="0.9" rx="2"
                  initial={{ height: 0, y: baseY }}
                  animate={{ height: hotfixH, y: baseY - hotfixH }}
                  transition={{ duration: 0.5, ease: 'easeOut', delay: i * 0.02 + 0.08 }}
                />
              )}
              {/* QA Miss dot */}
              {d.qaMissRate > 0 && (
                <circle cx={x + barW / 2} cy={baseY - hotfixH - 6} r="3" fill="var(--miss)" />
              )}
              {/* X label */}
              {showLabel && (
                <text
                  x={x + barW / 2}
                  y={baseY + 14}
                  textAnchor={totalBars > 6 ? 'end' : 'middle'}
                  fill="var(--t3)"
                  fontSize="9"
                  transform={totalBars > 6
                    ? `rotate(-40, ${x + barW / 2}, ${baseY + 14})`
                    : undefined}
                >
                  {formatPeriodLabel(d.period)}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {/* Legend */}
      <div style={{ display: 'flex', gap: 16, padding: '4px 0 0 40px' }}>
        {[
          { color: 'var(--clean)',  label: 'Clean Rate' },
          { color: 'var(--hotfix)', label: 'Hotfix Rate' },
          { color: 'var(--miss)',   label: 'QA Miss (dot)' },
        ].map(l => (
          <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <div style={{ width: 10, height: 10, borderRadius: 2, background: l.color }} />
            <span style={{ fontSize: 10, color: 'var(--t3)' }}>{l.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
