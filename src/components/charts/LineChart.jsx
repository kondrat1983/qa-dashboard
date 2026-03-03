import { useRef, useState, useEffect } from 'react';
import { motion } from 'framer-motion';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function formatLabel(period) {
  const s = String(period);
  const m = s.match(/^(\d{4})-(\d{2})$/);
  if (m) return `${MONTHS[parseInt(m[2], 10) - 1]} '${m[1].slice(2)}`;
  const q = s.match(/^(\d{4})-(Q\d)$/);
  if (q) return `${q[2]} '${q[1].slice(2)}`;
  const h = s.match(/^(\d{4})-(H\d)$/);
  if (h) return `${h[2]} '${h[1].slice(2)}`;
  const y = s.match(/^(\d{4})$/);
  if (y) return `'${y[1].slice(2)}`;
  return s;
}

function buildPath(points, xScale, yScale, chartH, padTop) {
  if (!points.length) return '';
  return points.map((p, i) => {
    const x = xScale(i);
    const y = padTop + chartH - yScale(p);
    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');
}

export default function LineChart({ data = [], height = 160 }) {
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

  if (!data.length) return (
    <div ref={wrapRef} style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--t3)', fontSize: 12 }}>
      No data for this period
    </div>
  );

  const padLeft   = 36;
  const padRight  = 16;
  const padTop    = 12;
  const padBottom = 32;
  const svgW  = containerW;
  const chartH = height - padTop - padBottom;

  const n = data.length;
  const xStep = n > 1 ? (svgW - padLeft - padRight) / (n - 1) : 0;

  function xScale(i) { return n === 1 ? svgW / 2 : padLeft + i * xStep; }
  function yScale(pct) { return (pct / 100) * chartH; }

  const cleanPts  = data.map(d => d.cleanRate  || 0);
  const hotfixPts = data.map(d => d.hotfixRate || 0);
  const missPts   = data.map(d => d.qaMissRate || 0);

  const cleanPath  = buildPath(cleanPts,  xScale, yScale, chartH, padTop);
  const hotfixPath = buildPath(hotfixPts, xScale, yScale, chartH, padTop);
  const missPath   = buildPath(missPts,   xScale, yScale, chartH, padTop);

  const hasMiss   = missPts.some(v => v > 0);
  const hasHotfix = hotfixPts.some(v => v > 0);

  // Area fill under clean line
  const areaPath = n > 1
    ? `${cleanPath} L ${xScale(n-1).toFixed(1)} ${(padTop + chartH).toFixed(1)} L ${xScale(0).toFixed(1)} ${(padTop + chartH).toFixed(1)} Z`
    : '';

  const labelStep = Math.max(1, Math.ceil(n / 10));

  return (
    <div ref={wrapRef} style={{ width: '100%' }}>
      <svg width="100%" height={height} viewBox={`0 0 ${svgW} ${height}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id="cleanGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="var(--clean)" stopOpacity="0.2"/>
            <stop offset="100%" stopColor="var(--clean)" stopOpacity="0.02"/>
          </linearGradient>
        </defs>

        {/* Grid lines */}
        {[0, 25, 50, 75, 100].map(v => {
          const y = padTop + chartH - yScale(v);
          return (
            <g key={v}>
              <line x1={padLeft} y1={y} x2={svgW - padRight} y2={y}
                stroke="var(--border)" strokeWidth="1"
                strokeDasharray={v === 0 ? '0' : '3 4'} />
              <text x={padLeft - 4} y={y + 3} textAnchor="end" fill="var(--t3)" fontSize="9">{v}%</text>
            </g>
          );
        })}

        {/* Area under clean line */}
        {areaPath && (
          <motion.path d={areaPath} fill="url(#cleanGrad)"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }} />
        )}

        {/* Hotfix line — dashed amber */}
        {hasHotfix && (
          <motion.path d={hotfixPath} fill="none"
            stroke="var(--hotfix)" strokeWidth="2"
            strokeLinejoin="round" strokeLinecap="round"
            strokeDasharray="5 3"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.9, ease: 'easeOut', delay: 0.15 }} />
        )}

        {/* QA Miss line — solid red */}
        {hasMiss && (
          <motion.path d={missPath} fill="none"
            stroke="var(--miss)" strokeWidth="2"
            strokeLinejoin="round" strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.9, ease: 'easeOut', delay: 0.25 }} />
        )}

        {/* Clean line — solid green (drawn on top) */}
        {cleanPath && (
          <motion.path d={cleanPath} fill="none"
            stroke="var(--clean)" strokeWidth="2.5"
            strokeLinejoin="round" strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.9, ease: 'easeOut' }} />
        )}

        {/* Dots + x labels */}
        {data.map((d, i) => {
          const x       = xScale(i);
          const cleanY  = padTop + chartH - yScale(d.cleanRate  || 0);
          const hotfixY = padTop + chartH - yScale(d.hotfixRate || 0);
          const missY   = padTop + chartH - yScale(d.qaMissRate || 0);
          const showLabel = i % labelStep === 0 || i === n - 1;

          return (
            <g key={d.period}>
              <motion.circle cx={x} cy={cleanY} r="3" fill="var(--clean)"
                initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.6 + i * 0.02 }} />

              {(d.hotfixRate || 0) > 0 && hasHotfix && (
                <motion.circle cx={x} cy={hotfixY} r="2.5" fill="var(--hotfix)"
                  initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.65 + i * 0.02 }} />
              )}

              {(d.qaMissRate || 0) > 0 && (
                <motion.circle cx={x} cy={missY} r="2.5" fill="var(--miss)"
                  initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.7 + i * 0.02 }} />
              )}

              {showLabel && (
                <text x={x} y={padTop + chartH + padBottom - 4}
                  textAnchor="middle" fill="var(--t3)" fontSize="9">
                  {formatLabel(d.period)}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {/* Legend */}
      <div style={{ display: 'flex', gap: 16, padding: '2px 0 0 36px' }}>
        {[
          { color: 'var(--clean)',  label: 'Clean Rate',  dash: false },
          { color: 'var(--hotfix)', label: 'Hotfix Rate', dash: true  },
          { color: 'var(--miss)',   label: 'QA Miss Rate', dash: false },
        ].map(l => (
          <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <svg width="16" height="6">
              <line x1="0" y1="3" x2="16" y2="3"
                stroke={l.color} strokeWidth="2"
                strokeDasharray={l.dash ? '4 2' : undefined} />
            </svg>
            <span style={{ fontSize: 10, color: 'var(--t3)' }}>{l.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
