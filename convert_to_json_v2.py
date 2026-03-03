#!/usr/bin/env python3
"""
convert_to_json_v2.py
Converts QA_Release_for_Claude_2024_2025.xlsx to the v2 JSON format:
  { projects: [...], updates: [...], hotfixes: [...] }

Usage:
  python convert_to_json_v2.py
  python convert_to_json_v2.py path/to/file.xlsx output.json
"""

import sys
import json
import re
from datetime import datetime
import pandas as pd

EXCEL_FILE  = sys.argv[1] if len(sys.argv) > 1 else '../uploads/QA_Release_for_Claude_2024_2025.xlsx'
OUTPUT_FILE = sys.argv[2] if len(sys.argv) > 2 else f'public/default_data.json'


def norm_date(val):
    if pd.isna(val):
        return ''
    if isinstance(val, datetime):
        return val.strftime('%Y-%m-%d')
    s = str(val).strip()
    for fmt in ('%d.%m.%Y', '%Y-%m-%d', '%m/%d/%Y', '%d/%m/%Y'):
        try:
            return datetime.strptime(s, fmt).strftime('%Y-%m-%d')
        except ValueError:
            pass
    return s


def norm_bool(val):
    if pd.isna(val):
        return False
    s = str(val).strip().lower()
    return s in ('yes', 'true', '1')


def norm_status(val, default='Ok'):
    if pd.isna(val):
        return default
    s = str(val).strip()
    return s if s and s != '-' else default


def is_hotfix_version(version_str):
    """Returns True if version looks like '35.1', '12.2', etc."""
    return bool(re.match(r'^\d+\.\d+', str(version_str).strip()))


def parent_version(hf_version):
    """'35.1' → '35', '35.1.1' → '35'"""
    return str(hf_version).split('.')[0]


def gen_id(prefix, *parts):
    safe = '_'.join(str(p).replace(' ', '_').replace('/', '_') for p in parts)
    return f"{prefix}_{safe}"


def main():
    print(f"Reading {EXCEL_FILE}…")
    df = pd.read_excel(EXCEL_FILE, sheet_name='Data', header=1)
    print(f"  {len(df)} rows loaded")

    # Normalize columns — handle different possible column names
    df.columns = [c.strip() for c in df.columns]
    col_map = {
        'game':      ['Game', 'game', 'GAME'],
        'store':     ['Store', 'store', 'STORE', 'Platform / Store', 'Platform/Store'],
        'update':    ['Update', 'update', 'UPDATE'],
        'type':      ['Type', 'type', 'TYPE', 'TeamType', 'Team Type'],
        'sub_date':  ['SubDate', 'Sub Date', 'sub_date', 'SUBDATE', 'Submission Date'],
        'sub_status':['SubStatus', 'Sub Status', 'sub_status', 'SUBSTATUS', 'Submission Status'],
        'rel_date':  ['RelDate', 'Rel Date', 'rel_date', 'RELDATE', 'Release Date'],
        'rel_status':['RelStatus', 'Rel Status', 'rel_status', 'RELSTATUS', 'Release Status'],
        'qa_fault':  ['QAFault', 'QA Fault', 'qa_fault', 'QAFAULT'],
        'details':   ['Details', 'details', 'DETAILS', 'Issues, HotFix Reason'],
    }

    col_names = {}
    for key, candidates in col_map.items():
        for c in candidates:
            if c in df.columns:
                col_names[key] = c
                break

    print("  Column mapping:", col_names)

    # ── Projects ──────────────────────────────────────────
    games = sorted(df[col_names['game']].dropna().unique())
    projects = [{'id': gen_id('proj', g), 'name': str(g)} for g in games]
    proj_id_map = {p['name']: p['id'] for p in projects}

    # ── Group rows by (game, version, type) ──────────────
    # Each unique group becomes one update or hotfix entity
    updates_map  = {}  # key → update dict
    hotfixes_map = {}  # key → hotfix dict

    for _, row in df.iterrows():
        game    = str(row[col_names['game']]).strip()
        store   = str(row[col_names['store']]).strip() if col_names.get('store') else ''
        version = str(row[col_names['update']]).strip() if col_names.get('update') else ''
        rtype   = str(row[col_names['type']]).strip().lower() if col_names.get('type') else ''

        sub_date   = norm_date(row.get(col_names.get('sub_date', ''), None))
        sub_status = norm_status(row.get(col_names.get('sub_status', ''), None))
        rel_date   = norm_date(row.get(col_names.get('rel_date', ''), None))
        rel_status = norm_status(row.get(col_names.get('rel_status', ''), None))
        qa_fault   = norm_bool(row.get(col_names.get('qa_fault', ''), None))
        details    = str(row.get(col_names.get('details', ''), '') or '').strip()

        proj_id = proj_id_map.get(game, '')
        if not proj_id:
            continue

        plat_entry = {'store': store}
        if sub_date: plat_entry['subDate'] = sub_date
        if rel_date: plat_entry['relDate']  = rel_date

        if is_hotfix_version(version):
            # This row belongs to a HOTFIX
            pv  = parent_version(version)
            key = (game, version)

            if key not in hotfixes_map:
                hotfixes_map[key] = {
                    'id':          gen_id('hf', game, version),
                    'updateId':    '',  # filled below
                    'projectId':   proj_id,
                    'version':     version,
                    'qaMiss':      qa_fault,
                    'subDate':     sub_date,
                    'relDate':     rel_date,
                    'subStatus':   sub_status,
                    'relStatus':   rel_status,
                    'description': details,
                    'platforms':   [],
                    '_game':       game,
                    '_parentVer':  pv,
                }
            else:
                # Accumulate qaMiss (OR logic)
                if qa_fault:
                    hotfixes_map[key]['qaMiss'] = True
                # Keep earliest subDate, latest relDate
                existing = hotfixes_map[key]
                if sub_date and (not existing['subDate'] or sub_date < existing['subDate']):
                    existing['subDate'] = sub_date
                if rel_date and (not existing['relDate'] or rel_date > existing['relDate']):
                    existing['relDate'] = rel_date
                if details and not existing['description']:
                    existing['description'] = details

            # Add platform entry (avoid duplicates)
            hf = hotfixes_map[key]
            if store and not any(p['store'] == store for p in hf['platforms']):
                hf['platforms'].append(plat_entry)

        else:
            # This row belongs to an UPDATE (or creation/dlc)
            key = (game, version)

            if key not in updates_map:
                updates_map[key] = {
                    'id':        gen_id('upd', game, version),
                    'projectId': proj_id,
                    'version':   version,
                    'subDate':   sub_date,
                    'relDate':   rel_date,
                    'subStatus': sub_status,
                    'relStatus': rel_status,
                    'platforms': [],
                    'notes':     details,
                }
            else:
                existing = updates_map[key]
                if sub_date and (not existing['subDate'] or sub_date < existing['subDate']):
                    existing['subDate'] = sub_date
                if rel_date and (not existing['relDate'] or rel_date > existing['relDate']):
                    existing['relDate'] = rel_date
                if details and not existing['notes']:
                    existing['notes'] = details

            upd = updates_map[key]
            if store and not any(p['store'] == store for p in upd['platforms']):
                upd['platforms'].append(plat_entry)

    # ── Link hotfixes to their parent updates ─────────────
    updates_list  = list(updates_map.values())
    hotfixes_list = list(hotfixes_map.values())

    # Build a quick lookup: (game, parentVersion) → update id
    upd_lookup = {(u['projectId'], u['version']): u['id'] for u in updates_list}

    for hf in hotfixes_list:
        proj_id    = hf['projectId']
        parent_ver = hf.pop('_parentVer', '')
        hf.pop('_game', '')
        parent_id  = upd_lookup.get((proj_id, parent_ver), '')
        hf['updateId'] = parent_id

    # ── Create synthetic parent updates for unlinked hotfixes ──
    for hf in hotfixes_list:
        if not hf['updateId']:
            parent_ver = hf['version'].split('.')[0]
            proj_id    = hf['projectId']
            syn_key    = (proj_id, parent_ver)
            if syn_key not in upd_lookup:
                syn_upd = {
                    'id':        gen_id('upd', proj_id, parent_ver) + '_syn',
                    'projectId': proj_id,
                    'version':   parent_ver,
                    'subDate':   hf.get('subDate', ''),
                    'relDate':   hf.get('relDate', ''),
                    'subStatus': hf.get('subStatus', 'Ok'),
                    'relStatus': hf.get('relStatus', 'Ok'),
                    'platforms': [],
                    'notes':     '(auto-created parent)',
                }
                updates_list.append(syn_upd)
                upd_lookup[syn_key] = syn_upd['id']
            hf['updateId'] = upd_lookup[syn_key]

    # Sort updates by date for cleanliness
    updates_list.sort(key=lambda u: (u['projectId'], u['relDate'] or u['subDate'] or ''))
    hotfixes_list.sort(key=lambda h: (h['projectId'], h['updateId'], h['version']))

    result = {
        'projects': projects,
        'updates':  updates_list,
        'hotfixes': hotfixes_list,
    }

    print(f"\nResults:")
    print(f"  Projects : {len(projects)}")
    print(f"  Updates  : {len(updates_list)}")
    print(f"  Hotfixes : {len(hotfixes_list)}")
    print(f"  QA Misses: {sum(1 for h in hotfixes_list if h['qaMiss'])}")
    unlinked = sum(1 for h in hotfixes_list if not h['updateId'])
    if unlinked:
        print(f"  ⚠ Unlinked hotfixes (no parent update found): {unlinked}")

    with open(OUTPUT_FILE, 'w') as f:
        json.dump(result, f, indent=2, ensure_ascii=False)

    print(f"\n✓ Saved to {OUTPUT_FILE}")


if __name__ == '__main__':
    main()
