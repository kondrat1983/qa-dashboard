/**
 * xlsxImporter.js
 * Parses the QA Release Excel file directly in the browser using SheetJS.
 * Replicates the logic of convert_to_json_v2.py.
 *
 * Expected sheet: "Data", headers on row 2 (index 1).
 * Returns: { projects, updates, hotfixes }
 */
import * as XLSX from 'xlsx';

// ── Helpers ────────────────────────────────────────────────────────────────

function normDate(val) {
  if (val === null || val === undefined || val === '') return '';
  // SheetJS can return JS Date objects for date cells
  if (val instanceof Date) {
    return val.toISOString().slice(0, 10);
  }
  const s = String(val).trim();
  if (!s || s === 'nan') return '';
  // Try DD.MM.YYYY
  const dmy = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2,'0')}-${dmy[1].padStart(2,'0')}`;
  // Try YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  // Try MM/DD/YYYY
  const mdy = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (mdy) return `${mdy[3]}-${mdy[1].padStart(2,'0')}-${mdy[2].padStart(2,'0')}`;
  return s;
}

function normBool(val) {
  if (!val) return false;
  return ['yes', 'true', '1', 'y'].includes(String(val).trim().toLowerCase());
}

function normStatus(val, fallback = 'Ok') {
  if (!val) return fallback;
  const s = String(val).trim();
  if (!s || s === '-' || s === 'nan') return fallback;
  // Normalise case: "Not ok" → "Not Ok"
  if (s.toLowerCase() === 'not ok') return 'Not Ok';
  return s;
}

function cleanStr(val) {
  if (!val) return '';
  const s = String(val).trim();
  if (s === 'nan' || s === 'NaN' || s === '-') return '';
  return s;
}

function genId(prefix, ...parts) {
  const safe = parts.map(p => String(p).replace(/[\s/\\]/g, '_')).join('_');
  return `${prefix}_${safe}`;
}

function isHotfixVersion(ver) {
  return /^\d+\.\d+/.test(String(ver).trim());
}

function parentVersion(ver) {
  return String(ver).split('.')[0];
}

// Column name candidates — matches the Python converter
const COL_MAP = {
  game:       ['Game', 'game', 'GAME'],
  store:      ['Store', 'store', 'STORE', 'Platform / Store', 'Platform/Store'],
  update:     ['Update', 'update', 'UPDATE'],
  type:       ['Type', 'type', 'TYPE', 'TeamType', 'Team Type'],
  sub_date:   ['SubDate', 'Sub Date', 'sub_date', 'SUBDATE', 'Submission Date'],
  sub_status: ['SubStatus', 'Sub Status', 'sub_status', 'SUBSTATUS', 'Submission Status'],
  rel_date:   ['RelDate', 'Rel Date', 'rel_date', 'RELDATE', 'Release Date'],
  rel_status: ['RelStatus', 'Rel Status', 'rel_status', 'RELSTATUS', 'Release Status'],
  qa_fault:   ['QAFault', 'QA Fault', 'qa_fault', 'QAFAULT'],
  details:    ['Details', 'details', 'DETAILS', 'Issues, HotFix Reason'],
};

function resolveColumns(headers) {
  const resolved = {};
  for (const [key, candidates] of Object.entries(COL_MAP)) {
    for (const c of candidates) {
      if (headers.includes(c)) { resolved[key] = c; break; }
    }
  }
  return resolved;
}

// ── Main export ────────────────────────────────────────────────────────────

/**
 * Reads an ArrayBuffer of an .xlsx file and returns { projects, updates, hotfixes }.
 * Throws a descriptive error string if the file can't be parsed.
 */
export function parseXlsx(arrayBuffer) {
  const wb = XLSX.read(arrayBuffer, { type: 'array', cellDates: true });

  // Find the "Data" sheet (case-insensitive)
  const sheetName = wb.SheetNames.find(n => n.toLowerCase() === 'data') || wb.SheetNames[0];
  if (!sheetName) throw new Error('No sheets found in the Excel file.');

  const ws = wb.Sheets[sheetName];

  // header: 1 → use row index 1 (the second row) as headers, like pandas header=1
  const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
  if (rows.length < 2) throw new Error('Sheet "Data" has fewer than 2 rows.');

  const headers = rows[1].map(h => String(h).trim());   // row index 1 = headers
  const dataRows = rows.slice(2);                         // everything after headers

  const cols = resolveColumns(headers);
  const missing = ['game', 'update'].filter(k => !cols[k]);
  if (missing.length) throw new Error(`Could not find required columns: ${missing.join(', ')}. Headers found: ${headers.join(', ')}`);

  function get(row, key) {
    const colName = cols[key];
    if (!colName) return '';
    const idx = headers.indexOf(colName);
    return idx >= 0 ? row[idx] : '';
  }

  // ── Collect projects ─────────────────────────────────────────────────────
  const gameNames = new Set();
  for (const row of dataRows) {
    const g = cleanStr(get(row, 'game'));
    if (g) gameNames.add(g);
  }
  const projects = [...gameNames].sort().map(name => ({
    id: genId('proj', name),
    name,
  }));
  const projIdMap = Object.fromEntries(projects.map(p => [p.name, p.id]));

  // ── Group rows into updates and hotfixes ─────────────────────────────────
  const updatesMap  = new Map(); // key → update object
  const hotfixesMap = new Map(); // key → hotfix object

  for (const row of dataRows) {
    const game    = cleanStr(get(row, 'game'));
    const store   = cleanStr(get(row, 'store'));
    const version = cleanStr(get(row, 'update'));
    if (!game || !version) continue;

    const projId    = projIdMap[game];
    if (!projId) continue;

    const subDate   = normDate(get(row, 'sub_date'));
    const subStatus = normStatus(get(row, 'sub_status'));
    const relDate   = normDate(get(row, 'rel_date'));
    const relStatus = normStatus(get(row, 'rel_status'));
    const qaFault   = normBool(get(row, 'qa_fault'));
    const details   = cleanStr(get(row, 'details'));

    const platEntry = { store };
    if (subDate) platEntry.subDate = subDate;
    if (relDate) platEntry.relDate = relDate;

    if (isHotfixVersion(version)) {
      // ── HOTFIX row ──
      const key = `${game}||${version}`;
      if (!hotfixesMap.has(key)) {
        hotfixesMap.set(key, {
          id:          genId('hf', game, version),
          updateId:    '',
          projectId:   projId,
          version,
          qaMiss:      qaFault,
          subDate,
          relDate,
          subStatus,
          relStatus,
          description: details,
          platforms:   [],
          _game:       game,
          _parentVer:  parentVersion(version),
        });
      } else {
        const hf = hotfixesMap.get(key);
        if (qaFault) hf.qaMiss = true;
        if (subDate && (!hf.subDate || subDate < hf.subDate)) hf.subDate = subDate;
        if (relDate && (!hf.relDate || relDate > hf.relDate)) hf.relDate = relDate;
        if (details && !hf.description) hf.description = details;
      }
      const hf = hotfixesMap.get(key);
      if (store && !hf.platforms.some(p => p.store === store)) {
        hf.platforms.push(platEntry);
      }

    } else {
      // ── UPDATE row ──
      const key = `${game}||${version}`;
      if (!updatesMap.has(key)) {
        updatesMap.set(key, {
          id:        genId('upd', game, version),
          projectId: projId,
          version,
          subDate,
          relDate,
          subStatus,
          relStatus,
          platforms: [],
          notes:     details,
        });
      } else {
        const upd = updatesMap.get(key);
        if (subDate && (!upd.subDate || subDate < upd.subDate)) upd.subDate = subDate;
        if (relDate && (!upd.relDate || relDate > upd.relDate)) upd.relDate = relDate;
        if (details && !upd.notes) upd.notes = details;
      }
      const upd = updatesMap.get(key);
      if (store && !upd.platforms.some(p => p.store === store)) {
        upd.platforms.push(platEntry);
      }
    }
  }

  // ── Link hotfixes → parent updates ──────────────────────────────────────
  const updatesList  = [...updatesMap.values()];
  const hotfixesList = [...hotfixesMap.values()];

  // (projId, version) → updateId
  const updLookup = new Map(updatesList.map(u => [`${u.projectId}||${u.version}`, u.id]));

  for (const hf of hotfixesList) {
    const lookupKey = `${hf.projectId}||${hf._parentVer}`;
    hf.updateId = updLookup.get(lookupKey) || '';
    delete hf._parentVer;
    delete hf._game;
  }

  // ── Synthetic parent updates for orphaned hotfixes ───────────────────────
  for (const hf of hotfixesList) {
    if (hf.updateId) continue;
    const pver   = hf.version.split('.')[0];
    const synKey = `${hf.projectId}||${pver}`;
    if (!updLookup.has(synKey)) {
      const synUpd = {
        id:        genId('upd', hf.projectId, pver) + '_syn',
        projectId: hf.projectId,
        version:   pver,
        subDate:   hf.subDate || '',
        relDate:   hf.relDate || '',
        subStatus: hf.subStatus || 'Ok',
        relStatus: hf.relStatus || 'Ok',
        platforms: [],
        notes:     '(auto-created parent)',
      };
      updatesList.push(synUpd);
      updLookup.set(synKey, synUpd.id);
    }
    hf.updateId = updLookup.get(synKey);
  }

  // ── Sort ──────────────────────────────────────────────────────────────────
  updatesList.sort((a, b) => {
    const da = a.relDate || a.subDate || '';
    const db = b.relDate || b.subDate || '';
    return a.projectId.localeCompare(b.projectId) || da.localeCompare(db);
  });
  hotfixesList.sort((a, b) =>
    a.projectId.localeCompare(b.projectId) ||
    a.updateId.localeCompare(b.updateId) ||
    a.version.localeCompare(b.version)
  );

  return { projects, updates: updatesList, hotfixes: hotfixesList };
}
