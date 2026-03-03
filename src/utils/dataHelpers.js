// ─────────────────────────────────────────────
// Core accessors
// ─────────────────────────────────────────────

export function updatesForProject(data, projectId) {
  return (data.updates || []).filter(u => u.projectId === projectId);
}

export function hotfixesForUpdate(data, updateId) {
  return (data.hotfixes || []).filter(h => h.updateId === updateId);
}

export function hotfixesForProject(data, projectId) {
  return (data.hotfixes || []).filter(h => h.projectId === projectId);
}

// ─────────────────────────────────────────────
// KPI helpers (core business logic)
// ─────────────────────────────────────────────

/**
 * Returns KPI object for a given set of updates + the full hotfixes list.
 * - hotfixRate   = updates that have ≥1 hotfix / total updates * 100
 * - cleanRate    = updates with 0 QA-Miss hotfixes / total updates * 100  (hotfixes alone don't reduce clean rate)
 * - qaMissRate   = updates with ≥1 qaMiss hotfix / total updates * 100
 * - hotfixCount  = total number of hotfix records
 * - qaMissCount  = hotfix records with qaMiss === true
 */
export function calcKpis(updates, hotfixes) {
  const total = updates.length;
  if (total === 0) return { hotfixRate: 0, cleanRate: 0, qaMissRate: 0, hotfixCount: 0, qaMissCount: 0, total: 0 };

  const hotfixSet  = new Set(hotfixes.map(h => h.updateId));
  const qaMissSet  = new Set(hotfixes.filter(h => h.qaMiss).map(h => h.updateId));

  const withHotfix = updates.filter(u => hotfixSet.has(u.id)).length;
  const withMiss   = updates.filter(u => qaMissSet.has(u.id)).length;

  return {
    total,
    hotfixRate:  Math.round((withHotfix / total) * 100),
    cleanRate:   Math.round(((total - withMiss) / total) * 100),
    qaMissRate:  Math.round((withMiss   / total) * 100),
    hotfixCount: hotfixes.length,
    qaMissCount: hotfixes.filter(h => h.qaMiss).length,
  };
}

// ─────────────────────────────────────────────
// Date / period helpers
// ─────────────────────────────────────────────

export function updateYear(u) {
  const d = u.relDate || u.subDate || '';
  return d.slice(0, 4);
}

export function updateYearMonth(u) {
  const d = u.relDate || u.subDate || '';
  return d.slice(0, 7); // "2024-06"
}

export function getYears(updates) {
  const set = new Set(updates.map(updateYear).filter(Boolean));
  return [...set].sort().reverse();
}

export function getAllYears(data) {
  return getYears(data.updates || []);
}

// Returns quarter string "2024-Q2"
function toQuarter(dateStr) {
  if (!dateStr) return '';
  const [y, m] = dateStr.split('-');
  const q = Math.ceil(parseInt(m) / 3);
  return `${y}-Q${q}`;
}

function toHalf(dateStr) {
  if (!dateStr) return '';
  const [y, m] = dateStr.split('-');
  const h = parseInt(m) <= 6 ? 'H1' : 'H2';
  return `${y}-${h}`;
}

function periodKey(u, granularity) {
  const d = u.relDate || u.subDate || '';
  if (!d) return 'Unknown';
  switch (granularity) {
    case 'month':   return d.slice(0, 7);
    case 'quarter': return toQuarter(d);
    case 'half':    return toHalf(d);
    case 'year':
    default:        return d.slice(0, 4);
  }
}

// ─────────────────────────────────────────────
// Filter helpers
// ─────────────────────────────────────────────

export function filterUpdates(data, { year = 'all', projectId = null } = {}) {
  let updates = data.updates || [];
  if (year !== 'all') updates = updates.filter(u => updateYear(u) === year);
  if (projectId)       updates = updates.filter(u => u.projectId === projectId);
  return updates;
}

export function filterHotfixes(data, updateIds) {
  const set = new Set(updateIds);
  return (data.hotfixes || []).filter(h => set.has(h.updateId));
}

// ─────────────────────────────────────────────
// Chart data builders
// ─────────────────────────────────────────────

/**
 * Builds period-bucketed chart data sorted chronologically.
 * Returns: [{ period, clean, hotfix, qaMiss }]
 */
export function buildPeriodChart(updates, hotfixes, granularity = 'month') {
  const byPeriod = {};
  for (const u of updates) {
    const p = periodKey(u, granularity);
    if (!byPeriod[p]) byPeriod[p] = { updates: [], hotfixes: [] };
    byPeriod[p].updates.push(u);
  }
  for (const h of hotfixes) {
    // find period from update
    const u = updates.find(u => u.id === h.updateId);
    if (!u) continue;
    const p = periodKey(u, granularity);
    if (!byPeriod[p]) byPeriod[p] = { updates: [], hotfixes: [] };
    byPeriod[p].hotfixes.push(h);
  }
  return Object.entries(byPeriod)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([period, { updates: us, hotfixes: hs }]) => {
      const kpi = calcKpis(us, hs);
      return { period, ...kpi };
    });
}

/**
 * Project leaderboard: returns projects sorted by KPI
 */
export function buildProjectList(data, year = 'all', sortKey = 'qaMissRate') {
  return (data.projects || []).map(p => {
    const us = filterUpdates(data, { year, projectId: p.id });
    const hs = filterHotfixes(data, us.map(u => u.id));
    const kpi = calcKpis(us, hs);
    return { ...p, kpi };
  }).sort((a, b) => {
    if (sortKey === 'name') return a.name.localeCompare(b.name);
    return (b.kpi[sortKey] ?? 0) - (a.kpi[sortKey] ?? 0);
  });
}

/**
 * Sparkline data: last N periods of qaMissRate for a project
 */
export function buildSparkline(data, projectId, granularity = 'month', n = 8) {
  const us = filterUpdates(data, { projectId });
  const hs = filterHotfixes(data, us.map(u => u.id));
  const chart = buildPeriodChart(us, hs, granularity);
  return chart.slice(-n).map(d => d.qaMissRate);
}

// ─────────────────────────────────────────────
// Comparison helpers
// ─────────────────────────────────────────────

export function filterByDateRange(updates, from, to) {
  return updates.filter(u => {
    const d = u.relDate || u.subDate || '';
    if (!d) return false;
    return (!from || d >= from) && (!to || d <= to);
  });
}
