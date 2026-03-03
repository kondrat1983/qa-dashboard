import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Sidebar from './components/Sidebar';
import Topbar  from './components/Topbar';
import LockModal from './components/LockModal';
import DashboardView    from './components/views/DashboardView';
import ProjectsView     from './components/views/ProjectsView';
import ProjectDetailView from './components/views/ProjectDetailView';
import UpdateDetailView  from './components/views/UpdateDetailView';
import CompareView      from './components/views/CompareView';
import { ProjectModal, UpdateModal, HotfixModal } from './components/modals/AdminModal';
import { loadData, saveData, exportJSON } from './utils/storage';
import { getAllYears } from './utils/dataHelpers';
import { parseXlsx } from './utils/xlsxImporter';
import { ROLE_VIEWER, ROLE_EDITOR, ROLE_ADMIN, SESSION_ROLE_KEY, GRANULARITIES } from './utils/constants';

const PAGE_TITLES = {
  dashboard: 'Dashboard',
  projects:  'Projects',
  detail:    'Project Detail',
  update:    'Update Detail',
  compare:   'Compare Periods',
};

export default function App() {
  const [data,        setData]       = useState(null);   // null = loading
  const [view,        setView]       = useState('dashboard');
  const [projectId,   setProjectId]  = useState(null);
  const [updateId,    setUpdateId]   = useState(null);
  const [year,        setYear]       = useState('all');
  const [granularity, setGranularity]= useState('month');
  const [role,        setRole]       = useState(() => sessionStorage.getItem(SESSION_ROLE_KEY) || ROLE_VIEWER);
  const [lockOpen,    setLockOpen]   = useState(false);

  // Modal state
  const [projectModal, setProjectModal] = useState(null); // null | { project? }
  const [updateModal,  setUpdateModal]  = useState(null); // null | { update?, projectId? }
  const [hotfixModal,  setHotfixModal]  = useState(null); // null | { hotfix?, updateId? }

  // ── Load data ─────────────────────────────────────────
  useEffect(() => {
    const saved = loadData();
    if (saved) {
      setData(saved);
      const years = getAllYears(saved);
      if (years.length > 0) setYear(years[0]);
      return;
    }
    fetch('/default_data.json')
      .then(r => r.json())
      .then(d => {
        saveData(d);
        setData(d);
        const years = getAllYears(d);
        if (years.length > 0) setYear(years[0]);
      })
      .catch(() => setData({ projects: [], updates: [], hotfixes: [] }));
  }, []);

  useEffect(() => { if (data) saveData(data); }, [data]);

  // ── Role persistence ──────────────────────────────────
  function handleRoleChange(r) {
    setRole(r);
    sessionStorage.setItem(SESSION_ROLE_KEY, r);
  }

  // ── Navigation ────────────────────────────────────────
  function navTo(v, opts = {}) {
    setView(v);
    if (opts.projectId !== undefined) setProjectId(opts.projectId);
    if (opts.updateId  !== undefined) setUpdateId(opts.updateId);
  }

  function handleNav(v) {
    if (v === 'projects') navTo('projects');
    else navTo(v);
  }

  function handleBack() {
    if (view === 'update')   navTo('detail', { projectId });
    else if (view === 'detail')   navTo('projects');
    else if (view === 'projects') navTo('dashboard');
    else if (view === 'compare')  navTo('dashboard');
  }

  // ── CRUD helpers ──────────────────────────────────────
  function saveProject(project) {
    setData(prev => {
      const idx = prev.projects.findIndex(p => p.id === project.id);
      const next = [...prev.projects];
      if (idx >= 0) next[idx] = project; else next.push(project);
      return { ...prev, projects: next };
    });
  }

  function deleteProject(id) {
    setData(prev => ({
      projects: prev.projects.filter(p => p.id !== id),
      updates:  prev.updates.filter(u => u.projectId !== id),
      hotfixes: prev.hotfixes.filter(h => {
        const u = prev.updates.find(u => u.id === h.updateId);
        return u && u.projectId !== id;
      }),
    }));
    navTo('projects');
  }

  function saveUpdate(update) {
    setData(prev => {
      const idx = prev.updates.findIndex(u => u.id === update.id);
      const next = [...prev.updates];
      if (idx >= 0) next[idx] = update; else next.push(update);
      return { ...prev, updates: next };
    });
  }

  function deleteUpdate(id) {
    setData(prev => ({
      ...prev,
      updates:  prev.updates.filter(u => u.id !== id),
      hotfixes: prev.hotfixes.filter(h => h.updateId !== id),
    }));
  }

  function saveHotfix(hotfix) {
    setData(prev => {
      const idx = prev.hotfixes.findIndex(h => h.id === hotfix.id);
      const next = [...prev.hotfixes];
      if (idx >= 0) next[idx] = hotfix; else next.push(hotfix);
      return { ...prev, hotfixes: next };
    });
  }

  function deleteHotfix(id) {
    setData(prev => ({ ...prev, hotfixes: prev.hotfixes.filter(h => h.id !== id) }));
  }

  function handleImport(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    const isXlsx = /\.(xlsx|xls|xlsm)$/i.test(file.name);

    if (isXlsx) {
      const reader = new FileReader();
      reader.onload = ev => {
        try {
          const d = parseXlsx(ev.target.result);
          saveData(d);
          setData(d);
          const years = getAllYears(d);
          if (years.length > 0) setYear(years[0]);
          alert(`✓ Imported from Excel:\n${d.projects.length} projects, ${d.updates.length} updates, ${d.hotfixes.length} hotfixes.`);
        } catch (err) {
          alert(`Failed to parse Excel file:\n${err.message || err}`);
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      // Legacy JSON import
      const reader = new FileReader();
      reader.onload = ev => {
        try {
          const d = JSON.parse(ev.target.result);
          if (!d.projects || !d.updates || !d.hotfixes) { alert('Invalid JSON format.'); return; }
          saveData(d);
          setData(d);
          const years = getAllYears(d);
          if (years.length > 0) setYear(years[0]);
          alert(`✓ Imported ${d.projects.length} projects, ${d.updates.length} updates, ${d.hotfixes.length} hotfixes.`);
        } catch { alert('Failed to parse JSON.'); }
      };
      reader.readAsText(file);
    }
  }

  // ── Loading ───────────────────────────────────────────
  if (!data) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', flexDirection: 'column', gap: 16, background: 'var(--bg)' }}>
        <div className="spinner"/>
        <div style={{ color: 'var(--t3)', fontSize: 13 }}>Loading data…</div>
      </div>
    );
  }

  const years = getAllYears(data);
  const currentProject = data.projects?.find(p => p.id === projectId);
  const currentUpdate  = data.updates?.find(u => u.id === updateId);

  function breadcrumb() {
    if (view === 'update' && currentUpdate) {
      return `${currentProject?.name || ''} › Update ${currentUpdate.version}`;
    }
    if (view === 'detail' && currentProject) return currentProject.name;
    return null;
  }

  const showGran = ['dashboard', 'detail', 'compare'].includes(view);

  return (
    <div className="shell">
      <Sidebar
        view={view}
        onNav={handleNav}
        role={role}
        onRoleClick={() => setLockOpen(true)}
      />

      <div className="main-area">
        <Topbar
          title={view === 'detail' ? (currentProject?.name || 'Project') : view === 'update' ? `Update ${currentUpdate?.version || ''}` : PAGE_TITLES[view]}
          breadcrumb={breadcrumb()}
          year={year}
          years={years}
          onYearChange={setYear}
          granularity={granularity}
          onGranChange={setGranularity}
          role={role}
          onRoleClick={() => setLockOpen(true)}
          showGranularity={showGran}
          onBack={view !== 'dashboard' ? handleBack : undefined}
          onAddProject={role === ROLE_ADMIN ? () => setProjectModal({}) : null}
          onAddUpdate={(role === ROLE_ADMIN || role === ROLE_EDITOR) ? () => setUpdateModal({ projectId: projectId || undefined }) : null}
          onExport={role === ROLE_ADMIN ? () => exportJSON(data) : null}
          onImport={role === ROLE_ADMIN ? handleImport : null}
        />

        <AnimatePresence mode="wait">
          <motion.div
            key={`${view}-${projectId}-${updateId}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{ flex: 1 }}
          >
            {view === 'dashboard' && (
              <DashboardView data={data} year={year} granularity={granularity}/>
            )}
            {view === 'projects' && (
              <ProjectsView
                data={data} year={year} role={role}
                onSelectProject={id => navTo('detail', { projectId: id })}
                onAddProject={() => setProjectModal({})}
              />
            )}
            {view === 'detail' && projectId && (
              <ProjectDetailView
                data={data} projectId={projectId} year={year} granularity={granularity} role={role}
                onSelectUpdate={id => navTo('update', { updateId: id })}
                onAddUpdate={() => setUpdateModal({ projectId })}
                onEditProject={() => setProjectModal({ project: currentProject })}
                onDeleteProject={() => { if (window.confirm('Delete project and all its data?')) deleteProject(projectId); }}
              />
            )}
            {view === 'update' && updateId && (
              <UpdateDetailView
                data={data} updateId={updateId} role={role}
                onEditUpdate={u => setUpdateModal({ update: u })}
                onAddHotfix={() => setHotfixModal({ updateId })}
                onEditHotfix={h => setHotfixModal({ hotfix: h })}
              />
            )}
            {view === 'compare' && (
              <CompareView data={data} granularity={granularity}/>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {lockOpen && (
          <LockModal currentRole={role} onClose={() => setLockOpen(false)} onRoleChange={handleRoleChange}/>
        )}
        {projectModal && (
          <ProjectModal
            project={projectModal.project}
            onSave={saveProject}
            onDelete={deleteProject}
            onClose={() => setProjectModal(null)}
          />
        )}
        {updateModal && (
          <UpdateModal
            update={updateModal.update}
            projects={data.projects}
            defaultProjectId={updateModal.projectId}
            onSave={saveUpdate}
            onDelete={deleteUpdate}
            onClose={() => setUpdateModal(null)}
          />
        )}
        {hotfixModal && (
          <HotfixModal
            hotfix={hotfixModal.hotfix}
            update={data.updates?.find(u => u.id === (hotfixModal.hotfix?.updateId || hotfixModal.updateId))}
            updates={data.updates || []}
            onSave={saveHotfix}
            onDelete={deleteHotfix}
            onClose={() => setHotfixModal(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
