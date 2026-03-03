import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SUB_STATUSES, REL_STATUSES } from '../../utils/constants';

const STORE_GROUPS = {
  'Mobile': ['iOS','Android','Amazon','Huawei','Samsung'],
  'PC/Console': ['PC','Switch','PS4','PS5','Xbox One','Xbox Series X','Mac'],
  'Streaming': ['Netflix','Apple Arcade','Xbox Game Pass'],
  'Web': ['Browser','Facebook'],
  'Other': ['China iOS','China Android','Galaxy Store','Windows Phone'],
};
const ALL_STORES = Object.values(STORE_GROUPS).flat();

function genId() { return `${Date.now()}-${Math.random().toString(36).slice(2,7)}`; }

// ─── Project Modal ────────────────────────────────────────
export function ProjectModal({ project, onSave, onDelete, onClose }) {
  const [name, setName] = useState(project?.name || '');

  function handleSave() {
    if (!name.trim()) return;
    onSave({ ...project, id: project?.id || genId(), name: name.trim() });
    onClose();
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <motion.div className="modal" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ duration: 0.18 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">{project ? 'Edit Project' : 'New Project'}</div>
          <button className="modal-close" onClick={onClose}><svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
        </div>
        <div className="modal-body">
          <div className="form-row">
            <label>Project Name</label>
            <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. A9 Legends" autoFocus onKeyDown={e => e.key === 'Enter' && handleSave()}/>
          </div>
        </div>
        <div className="modal-footer">
          {project && <button className="btn btn-danger" onClick={() => { if (window.confirm('Delete project and all its data?')) { onDelete(project.id); onClose(); } }}>Delete</button>}
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={!name.trim()}>Save</button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Platform picker shared component ────────────────────
function PlatformPicker({ platforms, onChange }) {
  const selected = new Map(platforms.map(p => [p.store, p]));

  function toggle(store) {
    if (selected.has(store)) {
      const next = platforms.filter(p => p.store !== store);
      onChange(next);
    } else {
      onChange([...platforms, { store, subDate: '', relDate: '' }]);
    }
  }

  function updateDate(store, field, val) {
    onChange(platforms.map(p => p.store === store ? { ...p, [field]: val } : p));
  }

  return (
    <div>
      <div className="store-grid">
        {Object.entries(STORE_GROUPS).map(([group, stores]) => (
          <div key={group} style={{ gridColumn: '1 / -1' }}>
            <div style={{ fontSize: 10, color: 'var(--t3)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '10px 0 6px', fontWeight: 600 }}>{group}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px,1fr))', gap: 4 }}>
              {stores.map(store => {
                const active = selected.has(store);
                const p = selected.get(store) || {};
                return (
                  <div key={store} className={`store-row ${active ? 'active' : ''}`} style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%' }}>
                      <input type="checkbox" className="store-checkbox" checked={active} onChange={() => toggle(store)}/>
                      <span className="store-name">{store}</span>
                    </div>
                    {active && (
                      <div className="store-dates">
                        <input type="date" value={p.subDate || ''} onChange={e => updateDate(store, 'subDate', e.target.value)} placeholder="Sub date"/>
                        <input type="date" value={p.relDate || ''} onChange={e => updateDate(store, 'relDate', e.target.value)} placeholder="Rel date"/>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Update Modal ────────────────────────────────────────
export function UpdateModal({ update, projects, defaultProjectId, onSave, onDelete, onClose }) {
  const [projectId, setProjectId] = useState(update?.projectId || defaultProjectId || '');
  const [version,   setVersion]   = useState(update?.version   || '');
  const [subDate,   setSubDate]   = useState(update?.subDate   || '');
  const [relDate,   setRelDate]   = useState(update?.relDate   || '');
  const [subStatus, setSubStatus] = useState(update?.subStatus || 'Ok');
  const [relStatus, setRelStatus] = useState(update?.relStatus || 'Ok');
  const [platforms, setPlatforms] = useState(update?.platforms || []);
  const [notes,     setNotes]     = useState(update?.notes     || '');

  function handleSave() {
    if (!version.trim() || !projectId) return;
    onSave({
      ...update,
      id: update?.id || genId(),
      projectId, version: version.trim(),
      subDate, relDate, subStatus, relStatus,
      platforms, notes,
    });
    onClose();
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <motion.div className="modal" style={{ maxWidth: 680 }} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ duration: 0.18 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">{update ? 'Edit Update' : 'New Update'}</div>
          <button className="modal-close" onClick={onClose}><svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
        </div>
        <div className="modal-body">
          <div className="form-row-2">
            <div className="form-row" style={{ marginBottom: 0 }}>
              <label>Project *</label>
              <select value={projectId} onChange={e => setProjectId(e.target.value)}>
                <option value="">— Select —</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="form-row" style={{ marginBottom: 0 }}>
              <label>Version *</label>
              <input type="text" value={version} onChange={e => setVersion(e.target.value)} placeholder="e.g. 35" autoFocus/>
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-row" style={{ marginBottom: 0 }}>
              <label>Sub Date</label>
              <input type="date" value={subDate} onChange={e => setSubDate(e.target.value)}/>
            </div>
            <div className="form-row" style={{ marginBottom: 0 }}>
              <label>Rel Date</label>
              <input type="date" value={relDate} onChange={e => setRelDate(e.target.value)}/>
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-row" style={{ marginBottom: 0 }}>
              <label>Sub Status</label>
              <select value={subStatus} onChange={e => setSubStatus(e.target.value)}>
                {SUB_STATUSES.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-row" style={{ marginBottom: 0 }}>
              <label>Rel Status</label>
              <select value={relStatus} onChange={e => setRelStatus(e.target.value)}>
                {REL_STATUSES.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div className="form-row">
            <label>Notes</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional notes…"/>
          </div>

          <div className="divider"/>
          <div style={{ marginBottom: 8 }}>
            <label>Platforms & Dates</label>
          </div>
          <PlatformPicker platforms={platforms} onChange={setPlatforms}/>
        </div>
        <div className="modal-footer">
          {update && <button className="btn btn-danger" onClick={() => { if (window.confirm('Delete this update?')) { onDelete(update.id); onClose(); } }}>Delete</button>}
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={!version.trim() || !projectId}>Save</button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Hotfix Modal ────────────────────────────────────────
export function HotfixModal({ hotfix, update, project, updates, onSave, onDelete, onClose }) {
  const [updateId,   setUpdateId]   = useState(hotfix?.updateId  || update?.id || '');
  const [version,    setVersion]    = useState(hotfix?.version   || '');
  const [qaMiss,     setQaMiss]     = useState(hotfix?.qaMiss    ?? false);
  const [subDate,    setSubDate]    = useState(hotfix?.subDate   || '');
  const [relDate,    setRelDate]    = useState(hotfix?.relDate   || '');
  const [subStatus,  setSubStatus]  = useState(hotfix?.subStatus || 'Ok');
  const [relStatus,  setRelStatus]  = useState(hotfix?.relStatus || 'Ok');
  const [platforms,  setPlatforms]  = useState(hotfix?.platforms || []);
  const [description,setDescription]= useState(hotfix?.description || '');

  // Auto-fill version from parent update
  useEffect(() => {
    if (!hotfix && updateId) {
      const u = updates.find(u => u.id === updateId);
      if (u && !version) setVersion(`${u.version}.1`);
    }
  }, [updateId]);

  function handleSave() {
    if (!version.trim() || !updateId) return;
    const u = updates.find(u => u.id === updateId);
    onSave({
      ...hotfix,
      id: hotfix?.id || genId(),
      updateId,
      projectId: u?.projectId || '',
      version: version.trim(),
      qaMiss, subDate, relDate, subStatus, relStatus,
      platforms, description,
    });
    onClose();
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <motion.div className="modal" style={{ maxWidth: 680 }} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ duration: 0.18 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">{hotfix ? 'Edit Hotfix' : 'New Hotfix'}</div>
          <button className="modal-close" onClick={onClose}><svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
        </div>
        <div className="modal-body">
          <div className="form-row-2">
            <div className="form-row" style={{ marginBottom: 0 }}>
              <label>Parent Update *</label>
              <select value={updateId} onChange={e => setUpdateId(e.target.value)}>
                <option value="">— Select —</option>
                {updates.map(u => {
                  const p = (update?.projectId === u.projectId || !update) ? u : null;
                  return <option key={u.id} value={u.id}>{u.version}</option>;
                })}
              </select>
            </div>
            <div className="form-row" style={{ marginBottom: 0 }}>
              <label>Hotfix Version *</label>
              <input type="text" value={version} onChange={e => setVersion(e.target.value)} placeholder="e.g. 35.1"/>
            </div>
          </div>

          <div className="toggle-row">
            <label style={{ marginBottom: 0 }}>QA Miss:</label>
            <button type="button" className={`toggle-btn ${qaMiss ? 'on-yes' : 'on-no'}`} onClick={() => setQaMiss(!qaMiss)}>
              {qaMiss ? '⚠ Yes — QA Miss' : '✓ No — Not a QA Miss'}
            </button>
          </div>

          <div className="form-row">
            <label>Description</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="What was fixed? Root cause?"/>
          </div>

          <div className="form-row-2">
            <div className="form-row" style={{ marginBottom: 0 }}>
              <label>Sub Date</label>
              <input type="date" value={subDate} onChange={e => setSubDate(e.target.value)}/>
            </div>
            <div className="form-row" style={{ marginBottom: 0 }}>
              <label>Rel Date</label>
              <input type="date" value={relDate} onChange={e => setRelDate(e.target.value)}/>
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-row" style={{ marginBottom: 0 }}>
              <label>Sub Status</label>
              <select value={subStatus} onChange={e => setSubStatus(e.target.value)}>
                {SUB_STATUSES.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-row" style={{ marginBottom: 0 }}>
              <label>Rel Status</label>
              <select value={relStatus} onChange={e => setRelStatus(e.target.value)}>
                {REL_STATUSES.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div className="divider"/>
          <div style={{ marginBottom: 8 }}><label>Platforms & Dates</label></div>
          <PlatformPicker platforms={platforms} onChange={setPlatforms}/>
        </div>
        <div className="modal-footer">
          {hotfix && <button className="btn btn-danger" onClick={() => { if (window.confirm('Delete this hotfix?')) { onDelete(hotfix.id); onClose(); } }}>Delete</button>}
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={!version.trim() || !updateId}>Save</button>
        </div>
      </motion.div>
    </div>
  );
}
