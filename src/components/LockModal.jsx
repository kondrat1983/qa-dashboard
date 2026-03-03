import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ADMIN_PIN, EDITOR_PIN, ROLE_ADMIN, ROLE_EDITOR, ROLE_VIEWER } from '../utils/constants';

export default function LockModal({ currentRole, onClose, onRoleChange }) {
  const [pin, setPin]   = useState('');
  const [err, setErr]   = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    if (pin === ADMIN_PIN)  { onRoleChange(ROLE_ADMIN);  onClose(); return; }
    if (pin === EDITOR_PIN) { onRoleChange(ROLE_EDITOR); onClose(); return; }
    setErr('Incorrect PIN. Try again.');
    setPin('');
  }

  function handleLogout() {
    onRoleChange(ROLE_VIEWER);
    onClose();
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <motion.div
        className="lock-modal"
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.92 }}
        transition={{ duration: 0.2 }}
        onClick={e => e.stopPropagation()}
      >
        <div className="lock-icon-wrap">
          <svg viewBox="0 0 24 24">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
            <path d="M7 11V7a5 5 0 0110 0v4"/>
          </svg>
        </div>

        <div className="lock-title">Access Control</div>
        <div className="lock-sub">
          {currentRole === ROLE_VIEWER
            ? 'Enter PIN to switch to Admin or Editor mode'
            : `Currently: ${currentRole === ROLE_ADMIN ? 'Admin' : 'Editor'}`}
        </div>

        <form onSubmit={handleSubmit} style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input
            className="pin-input"
            type="password"
            placeholder="••••"
            value={pin}
            onChange={e => { setPin(e.target.value); setErr(''); }}
            autoFocus
          />
          {err && <div className="lock-error">{err}</div>}
          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 4 }}>
            Unlock
          </button>
        </form>

        {currentRole !== ROLE_VIEWER && (
          <button className="btn btn-danger btn-sm" onClick={handleLogout} style={{ width: '100%', justifyContent: 'center' }}>
            Switch to Viewer Mode
          </button>
        )}

        <button className="btn btn-ghost btn-sm" onClick={onClose} style={{ width: '100%', justifyContent: 'center' }}>
          Cancel
        </button>
      </motion.div>
    </div>
  );
}
